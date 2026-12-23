'use client'

import { createContext, useContext } from 'react'
import { MARKET_CLOSED, type MarketOpen } from '@/lib/features'

const Context = createContext<MarketOpen>(MARKET_CLOSED)

/** Khu mua bán nào đã có dữ liệu, cho các phần chạy trên trình duyệt (bản đồ 9 bước) */
export const MarketProvider = Context.Provider
export const useMarketOpen = () => useContext(Context)
