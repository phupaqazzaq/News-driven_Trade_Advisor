import axios from 'axios'

export const analyze = (ticker, force = false) =>
  axios.get(`/analyze/${ticker.toUpperCase()}${force ? '?force=true' : ''}`).then(r => r.data)

export const getChart = (ticker, period = '6mo') =>
  axios.get(`/chart/${ticker.toUpperCase()}?period=${period}`).then(r => r.data)

export const getHistory = (ticker, limit = 20) =>
  axios.get(`/history/${ticker.toUpperCase()}?limit=${limit}`).then(r => r.data)

export const getWatchlist = () =>
  axios.get('/watchlist').then(r => r.data)

export const addToWatchlist = (ticker) =>
  axios.post(`/watchlist/${ticker.toUpperCase()}`).then(r => r.data)

export const removeFromWatchlist = (ticker) =>
  axios.delete(`/watchlist/${ticker.toUpperCase()}`).then(r => r.data)

export const getRankings = (market = 'US', limit = 50) =>
  axios.get(`/rankings?market=${market}&limit=${limit}`).then(r => r.data)

export const triggerRankingsRun = (market = 'ALL') =>
  axios.post(`/rankings/run?market=${market}`).then(r => r.data)

export const getTickerRank = (ticker, limit = 1) =>
  axios.get(`/rankings/${ticker.toUpperCase()}?limit=${limit}`).then(r => r.data)

export const getAnalyst = (ticker) =>
  axios.get(`/analyst/${ticker.toUpperCase()}`).then(r => r.data)

export const getMarketNews = () =>
  axios.get('/news/market').then(r => r.data)
