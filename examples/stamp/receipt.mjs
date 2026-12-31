import { Interface, getAddress, ZeroAddress, ZeroHash, isHexString } from 'ethers'

export const chainId = 31337
export function requireChain(value) {
  if (BigInt(value) !== BigInt(chainId)) throw Error('network')
}
export function assertDigest(value) {
  if (!isHexString(value, 32) || value === ZeroHash) throw Error('digest')
}
export function contract(spec) {
  const abi = new Interface(spec.abi)
  return {
    encode(digest, write = false) {
      assertDigest(digest)
      return abi.encodeFunctionData(write ? 'record' : 'lookup', [digest])
    },
    decode(digest, output) {
      const [creator, block, time] = abi.decodeFunctionResult('lookup', output)
      if (creator === ZeroAddress) return null
      return { digest, creator, block: Number(block), time: Number(time) }
    },
    verify(address, lookup, log, hash, submitted, block, gas) {
      if (!lookup || !log || !isHexString(hash, 32) || getAddress(log.address) !== getAddress(address))
        throw Error('receipt')
      const decoded = abi.parseLog(log)
      if (
        decoded?.name !== 'Recorded' ||
        decoded.args.digest !== lookup.digest ||
        getAddress(submitted) !== lookup.creator ||
        decoded.args.creator !== lookup.creator ||
        Number(decoded.args.atBlock) !== lookup.block ||
        Number(decoded.args.recordedAt) !== lookup.time ||
        lookup.block !== Number(block)
      )
        throw Error('receipt')
      return { ...lookup, address: getAddress(address), hash, gas: Number(gas), chainId, event: decoded.name }
    },
  }
}
