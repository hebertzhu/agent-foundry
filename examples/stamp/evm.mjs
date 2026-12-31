import { createVM, runTx } from '@ethereumjs/vm'
import { createCustomCommon, Mainnet, Hardfork } from '@ethereumjs/common'
import { createLegacyTx, createLegacyTxFromRLP } from '@ethereumjs/tx'
import { createBlock } from '@ethereumjs/block'
import { createAccount, createAddressFromPrivateKey, bytesToHex, hexToBytes } from '@ethereumjs/util'
import { getAddress } from 'ethers'
import { contract, chainId } from './receipt.mjs'

// Signed transactions and block timestamps can be replayed inside this tab.
// Private keys are ephemeral. No RPC, wallets, file names or document bytes.
export async function sandbox(spec, ledger = [], remember = () => {}) {
  if (!Array.isArray(ledger) || ledger.length > 129) throw Error('ledger')
  const book = contract(spec)
  const common = createCustomCommon({ name: 'arcbolt-workshop', chainId }, Mainnet, {
    hardfork: Hardfork.Shanghai,
  })
  const vm = await createVM({ common })
  const wallets = ['A', 'B'].map((label) => {
    const key = crypto.getRandomValues(new Uint8Array(32))
    return { key, label, address: createAddressFromPrivateKey(key) }
  })
  const accounts = wallets.map((a) => getAddress(a.address.toString()))
  let number = 0,
    stamp = 0,
    address = null,
    active = false
  const signed = [],
    records = []
  const deposit = async (from) => {
    let value = await vm.stateManager.getAccount(from)
    if (!value) {
      value = createAccount({ nonce: 0n, balance: 10n ** 20n })
      await vm.stateManager.putAccount(from, value)
    }
    return value.nonce
  }

  async function createTx(slot, digest) {
    const from = wallets[slot]
    if (!from) throw Error('account')
    const nonce = await deposit(from.address)
    return createLegacyTx(
      {
        nonce,
        gasPrice: 2000000000n,
        gasLimit: 1600000n,
        value: 0n,
        to: address ?? undefined,
        data: hexToBytes(address ? book.encode(digest, true) : spec.bytecode),
      },
      { common },
    ).sign(from.key)
  }
  function block() {
    return createBlock(
      {
        header: {
          number: BigInt(number),
          timestamp: BigInt(stamp),
          gasLimit: 30000000n,
          baseFeePerGas: 1000000000n,
        },
      },
      { common },
    )
  }
  async function lookup(digest) {
    const data = hexToBytes(book.encode(digest))
    await vm.stateManager.checkpoint()
    try {
      const result = await vm.evm.runCall({
        block: block(),
        to: address,
        data,
        isStatic: true,
        gasLimit: 500000n,
      })
      if (result.execResult.exceptionError) throw Error('lookup')
      return book.decode(digest, bytesToHex(result.execResult.returnValue))
    } finally {
      await vm.stateManager.revert()
    }
  }

  async function commit(tx, when) {
    if (
      !Number.isSafeInteger(when) ||
      when <= stamp ||
      when > 253402300799 ||
      tx.value !== 0n ||
      tx.gasLimit !== 1600000n ||
      !tx.verifySignature()
    )
      throw Error('ledger')
    const data = bytesToHex(tx.data)
    const digest = '0x' + data.slice(10)
    if (
      !address
        ? data !== spec.bytecode || tx.to
        : address.toString() !== tx.to?.toString() || data !== book.encode(digest, true)
    )
      throw Error('ledger')
    const from = tx.getSenderAddress()
    await deposit(from)
    number++
    stamp = when
    const result = await runTx(vm, { tx, block: block() })
    if (result.execResult.exceptionError || result.receipt.status !== 1) throw Error('execution')
    let record
    if (!address) {
      address = result.createdAddress
      if (!address || bytesToHex(await vm.stateManager.getCode(address)) !== spec.runtime)
        throw Error('deploy')
    } else {
      if (result.receipt.logs.length !== 1) throw Error('receipt')
      const [to, topics, contents] = result.receipt.logs[0]
      record = book.verify(
        address.toString(),
        await lookup(digest),
        {
          address: bytesToHex(to),
          topics: topics.map((v) => bytesToHex(v)),
          data: bytesToHex(contents),
        },
        bytesToHex(tx.hash()),
        from.toString(),
        number,
        result.totalGasSpent,
      )
      records.unshift(record)
    }
    signed.push({ bytes: bytesToHex(tx.serialize()), when })
    return record
  }
  const now = () => Math.max(stamp + 1, Math.floor(Date.now() / 1000))
  if (!ledger.length) await commit(await createTx(0), now())
  for (const item of ledger) {
    if (typeof item.bytes !== 'string' || item.bytes.length > 6000) throw Error('ledger')
    const tx = createLegacyTxFromRLP(hexToBytes(item.bytes), { common })
    await commit(tx, item.when)
  }
  remember(signed)
  return {
    kind: 'sandbox',
    address: getAddress(address.toString()),
    accounts,
    records,
    async find(digest) {
      const result = await lookup(digest)
      const record = records.find((r) => r.digest === digest)
      if (!result && !record) return null
      if (
        !record ||
        record.creator !== result?.creator ||
        record.block !== result.block ||
        record.time !== result.time
      )
        throw Error('receipt')
      return record
    },
    async send(slot, digest, expected) {
      if (accounts[slot] !== expected) throw Error('account')
      if (active) throw Error('busy')
      if (signed.length >= 129) throw Error('full')
      active = true
      try {
        if (await lookup(digest)) throw Error('duplicate')
        const record = await commit(await createTx(slot, digest), now())
        remember(signed)
        return record
      } finally {
        active = false
      }
    },
  }
}
