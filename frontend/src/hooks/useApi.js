import { useCallback, useEffect, useState } from 'react'

export function useApi(fetcher, dependencies = [], initialData = null) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetcher()
      setData(result)
      return result
    } catch (requestError) {
      setError(requestError.message || 'Unable to load data')
      return null
    } finally {
      setLoading(false)
    }
  }, dependencies)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetcher()
      .then((result) => {
        if (active) {
          setData(result)
          setError(null)
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load data')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, dependencies)

  return { data, loading, error, refetch: load }
}
