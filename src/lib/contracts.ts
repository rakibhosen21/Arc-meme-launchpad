// Contract ABIs and addresses for frontend reads/writes.
// Native USDC on Arc — no ERC20 USDC contract.

import FactoryAbi from '../abis/LaunchpadFactory.json';
import CurveAbi from '../abis/BondingCurve.json';
import MemeTokenAbi from '../abis/MemeToken.json';
import { DEPLOYMENTS } from '../deployments';
import type { Abi, Address } from 'viem';

export const ZERO_ADDRESS: Address = '0x0000000000000000000000000000000000000000';

export const factoryAbi = FactoryAbi as Abi;
export const curveAbi = CurveAbi as Abi;
export const memeTokenAbi = MemeTokenAbi as Abi;

export const CONTRACTS = {
  factory: (DEPLOYMENTS.launchpadFactory as Address) ?? ZERO_ADDRESS,
  curve: (DEPLOYMENTS.bondingCurve as Address) ?? ZERO_ADDRESS,
  chainId: DEPLOYMENTS.chainId,
  curveDeployBlock: BigInt((DEPLOYMENTS as any).bondingCurveDeployBlock ?? 0),
};

export const LAUNCH_FEE = 1n * 10n ** 18n;
export const CURVE_SUPPLY = 1_000_000_000n * 10n ** 18n;
export const GRADUATION_THRESHOLD = 10_000n * 10n ** 18n;

export const isContractsDeployed = () =>
  CONTRACTS.factory !== ZERO_ADDRESS && CONTRACTS.curve !== ZERO_ADDRESS;
