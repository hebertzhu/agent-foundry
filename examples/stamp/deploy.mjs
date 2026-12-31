import { getAddress } from 'ethers'
import { compile } from './compile.mjs'
import { requireAnvil } from './anvil.mjs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export async function deploy(port = 8545) {
  if (!Number.isSafeInteger(port) || port < 1024 || port > 65535) throw Error('Invalid local port')
  const url = 'http://127.0.0.1:' + port
  const call = async (method, params = []) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
    })
    const data = await response.json()
    if (!response.ok || data.error) throw Error('Anvil did not accept ' + method)
    return data.result
  }
  await requireAnvil(call)
  const spec = await compile()
  const [from] = await call('eth_accounts')
  if (!from) throw Error('No local Anvil account')
  await requireAnvil(call)
  const hash = await call('eth_sendTransaction', [
    { chainId: '0x7a69', from: getAddress(from), gas: '0x186a00', value: '0x0', data: spec.bytecode },
  ])
  for (let n = 0; n < 30; n++) {
    const receipt = await call('eth_getTransactionReceipt', [hash])
    if (receipt) {
      if (receipt.status !== '0x1') throw Error('Deployment reverted')
      const address = getAddress(receipt.contractAddress)
      if ((await call('eth_getCode', [address, 'latest'])) !== spec.runtime)
        throw Error('Unexpected contract')
      return address
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  throw Error('Check the local chain before retrying')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 8545)
  console.log('ProofBook · Anvil 31337 · ' + (await deploy(port)))
}
