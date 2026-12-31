import solc from 'solc'
import { readFile } from 'node:fs/promises'

export async function source() {
  return (await readFile(new URL('./ProofBook.sol', import.meta.url), 'utf8')).replace(/\r\n?/g, '\n')
}

export async function compile() {
  // The source hash is embedded in the deployed code. Normalize editor EOLs.
  const content = await source()
  if (!solc.version().startsWith('0.8.30+')) throw Error('Use the locked compiler')
  const options = {
    language: 'Solidity',
    sources: { 'ProofBook.sol': { content } },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: 'shanghai',
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
    },
  }
  const output = JSON.parse(solc.compile(JSON.stringify(options)))
  const errors = output.errors?.filter((e) => e.severity === 'error')
  if (errors?.length) throw Error(errors.map((e) => e.formattedMessage).join('\n'))
  const { abi, evm } = output.contracts['ProofBook.sol'].ProofBook
  return { abi, bytecode: '0x' + evm.bytecode.object, runtime: '0x' + evm.deployedBytecode.object }
}
