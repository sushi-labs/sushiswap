import { parseAbi } from 'viem'

export const merklDistributor = {
  address: '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae',
  abi: parseAbi([
    'function claim(address[] users, address[] tokens, uint256[] amounts, bytes32[][] proofs)',
    'function claimed(address user, address token) view returns (uint208 amount, uint48 timestamp, bytes32 merkleRoot)',
  ]),
} as const
