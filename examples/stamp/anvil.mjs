import { getAddress, isHexString } from 'ethers'
import { chainId, contract, requireChain } from './receipt.mjs'

// Optional local-only adapter. It never switches networks or imports accounts.
// Signatures are requested only for a single zero-value ProofBook.record call.
export async function requireAnvil(call) {
  requireChain(await call('eth_chainId'))
  if (!/^anvil(?:[ /]|$)/i.test(await call('web3_clientVersion'))) throw Error('network')
}
export async function anvil(spec, provider, location, onChange) {
  const address = getAddress(location.trim())
  let stopped = false
  const call = (method, params = []) => provider.request({ method, params })
  const book = contract(spec)
  const check = async () => {
    if (stopped) throw Error('network')
    await requireAnvil(call)
    if ((await call('eth_getCode', [address, 'latest'])) !== spec.runtime) throw Error('contract')
    if (stopped) throw Error('network')
  }
  await check()
  const accounts = (await call('eth_requestAccounts')).map((a) => getAddress(a))
  if (!accounts.length) throw Error('account')
  await check()
  const records = []
  function invalidate() {
    if (stopped) return
    detach()
    onChange()
  }
  const events = ['accountsChanged', 'chainChanged', 'disconnect']
  function detach() {
    stopped = true
    for (const event of events) provider.removeListener?.(event, invalidate)
  }
  for (const event of events) provider.on?.(event, invalidate)
  async function find(digest, expectedHash = '') {
    await check()
    const result = book.decode(
      digest,
      await call('eth_call', [{ to: address, data: book.encode(digest) }, 'latest']),
    )
    if (!result) return null
    const block = '0x' + result.block.toString(16)
    const logs = await call('eth_getLogs', [
      { address, fromBlock: block, toBlock: block, topics: [null, digest] },
    ])
    if (logs.length !== 1 || logs[0].removed) throw Error('receipt')
    const hash = logs[0].transactionHash
    const receipt = await call('eth_getTransactionReceipt', [hash])
    if (
      !receipt ||
      BigInt(receipt.status) !== 1n ||
      receipt.transactionHash !== hash ||
      (expectedHash && expectedHash !== hash) ||
      getAddress(receipt.to) !== address ||
      receipt.logs.length !== 1
    )
      throw Error('receipt')
    const record = book.verify(
      address,
      result,
      receipt.logs[0],
      hash,
      receipt.from,
      BigInt(receipt.blockNumber),
      BigInt(receipt.gasUsed),
    )
    await check()
    if (!records.some((r) => r.hash === record.hash)) records.unshift(record)
    return record
  }
  return {
    kind: 'anvil',
    address,
    accounts,
    records,
    detach,
    find,
    async send(slot, digest, expected) {
      if (await find(digest)) throw Error('duplicate')
      const selected = accounts[slot]
      const now = (await call('eth_accounts')).map((a) => getAddress(a))
      if (!selected || expected !== selected || now[slot] !== selected) throw Error('account')
      await check()
      const hash = await call('eth_sendTransaction', [
        {
          from: selected,
          to: address,
          value: '0x0',
          chainId: '0x' + chainId.toString(16),
          data: book.encode(digest, true),
        },
      ])
      if (!isHexString(hash, 32)) throw Error('receipt')
      for (let n = 0; n < 28; n++) {
        await check()
        const result = await call('eth_getTransactionReceipt', [hash])
        if (result) {
          if (BigInt(result.status) !== 1n) throw Error('execution')
          const record = await find(digest, hash)
          if (record?.creator !== selected) throw Error('receipt')
          return record
        }
        await new Promise((resolve) => setTimeout(resolve, 430))
      }
      throw Error('pending')
    },
  }
}
