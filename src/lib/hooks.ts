import { useMemo } from 'react';
import { useBalance, useReadContract, useReadContracts } from 'wagmi';
import { type Address, formatUnits } from 'viem';
import { CONTRACTS, curveAbi, factoryAbi, memeTokenAbi } from './contracts';

export interface TokenSummary {
  address: Address;
  name: string;
  symbol: string;
  imageURI: string;
  description: string;
  creator: Address;
  launchedAt: bigint;
  priceWei: bigint;
  realReserve: bigint;
  tokensSold: bigint;
  graduated: boolean;
  marketCapUSDC: number;
  priceUSDC: number;
}

export function useTokenList(offset = 0n, limit = 24n) {
  return useReadContract({
    address: CONTRACTS.factory,
    abi: factoryAbi,
    functionName: 'tokensPaged',
    args: [offset, limit],
    chainId: CONTRACTS.chainId,
  });
}

export function useTokenSummaries(tokens: readonly Address[] | undefined) {
  const contracts = useMemo(() => {
    if (!tokens?.length) return [];
    return tokens.flatMap((addr) => [
      {
        address: CONTRACTS.factory,
        abi: factoryAbi,
        functionName: 'tokenInfo',
        args: [addr],
        chainId: CONTRACTS.chainId,
      },
      {
        address: CONTRACTS.curve,
        abi: curveAbi,
        functionName: 'getCurve',
        args: [addr],
        chainId: CONTRACTS.chainId,
      },
    ]);
  }, [tokens]);

  const { data, isLoading, refetch } = useReadContracts({
    contracts: contracts as any,
    allowFailure: true,
  });

  const summaries = useMemo<TokenSummary[]>(() => {
    if (!tokens?.length || !data) return [];
    const out: TokenSummary[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const infoRes = data[i * 2];
      const stateRes = data[i * 2 + 1];
      if (infoRes?.status !== 'success' || stateRes?.status !== 'success') continue;
      const info = infoRes.result as any;
      const state = stateRes.result as any;
      const priceWei = state.price ?? state[7] ?? 0n;
      const tokensSold = state.tokensSold ?? state[1] ?? 0n;
      const realReserve = state.realReserve ?? state[0] ?? 0n;
      const graduated = state.graduated ?? state[5] ?? false;
      const priceUSDC = Number(formatUnits(priceWei, 18));
      const tokensSoldFloat = Number(formatUnits(tokensSold, 18));
      out.push({
        address: tokens[i],
        name: info.name ?? info[2],
        symbol: info.symbol ?? info[3],
        imageURI: info.imageURI ?? info[4],
        description: info.description ?? info[5],
        creator: info.creator ?? info[0],
        launchedAt: info.launchedAt ?? info[1],
        priceWei,
        realReserve,
        tokensSold,
        graduated,
        priceUSDC,
        marketCapUSDC: priceUSDC * tokensSoldFloat,
      });
    }
    return out;
  }, [tokens, data]);

  return { summaries, isLoading, refetch };
}

export function useTokenSummary(token: Address | undefined) {
  const list = useMemo(() => (token ? [token] : []), [token]);
  const { summaries, isLoading, refetch } = useTokenSummaries(list);
  return { summary: summaries[0], isLoading, refetch };
}

/// Native USDC balance (Arc) / ETH balance (Hardhat local).
export function useNativeBalance(user: Address | undefined) {
  return useBalance({
    address: user,
    chainId: CONTRACTS.chainId,
    query: { enabled: !!user },
  });
}

export function useTokenBalance(token: Address | undefined, user: Address | undefined) {
  return useReadContract({
    address: token,
    abi: memeTokenAbi,
    functionName: 'balanceOf',
    args: user ? [user] : undefined,
    chainId: CONTRACTS.chainId,
    query: { enabled: !!token && !!user },
  });
}

export function useQuoteBuy(token: Address | undefined, usdcIn: bigint) {
  return useReadContract({
    address: CONTRACTS.curve,
    abi: curveAbi,
    functionName: 'quoteBuy',
    args: token ? [token, usdcIn] : undefined,
    chainId: CONTRACTS.chainId,
    query: { enabled: !!token && usdcIn > 0n },
  });
}

export function useQuoteSell(token: Address | undefined, tokensIn: bigint) {
  return useReadContract({
    address: CONTRACTS.curve,
    abi: curveAbi,
    functionName: 'quoteSell',
    args: token ? [token, tokensIn] : undefined,
    chainId: CONTRACTS.chainId,
    query: { enabled: !!token && tokensIn > 0n },
  });
}

export function useTokenAllowance(token: Address | undefined, user: Address | undefined, spender: Address) {
  return useReadContract({
    address: token,
    abi: memeTokenAbi,
    functionName: 'allowance',
    args: user ? [user, spender] : undefined,
    chainId: CONTRACTS.chainId,
    query: { enabled: !!token && !!user },
  });
}
