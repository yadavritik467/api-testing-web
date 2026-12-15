import { useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  getCollectionVariables,
  updateCollectionVariables,
} from '../api/collectionVariables'
import { useAuth } from '../context/Auth'
import { useCollection } from '../context/Collection'

export const useCollectionVariables = () => {
  const { collectionId } = useParams()
  const { token } = useAuth()
  const {
    globalHeaders,
    environments,
    setGlobalHeaders,
    setEnvironments,
  } = useCollection()
  const loadedRef = useRef(false)
  const savedRef = useRef('')

  useEffect(() => {
    if (!token || !collectionId) return

    let active = true
    loadedRef.current = false

    getCollectionVariables(token, Number(collectionId))
      .then((data) => {
        if (!active) return
        savedRef.current = JSON.stringify(data)
        setGlobalHeaders(data.headers)
        setEnvironments(data.environments)
        loadedRef.current = true
      })
      .catch(() => {
        if (active) toast.error('Could not load collection variables')
      })

    return () => {
      active = false
    }
  }, [collectionId, token, setGlobalHeaders, setEnvironments])

  useEffect(() => {
    if (!token || !collectionId || !loadedRef.current) return

    const payload = { headers: globalHeaders, environments }
    const snapshot = JSON.stringify(payload)

    if (snapshot === savedRef.current) return

    const timer = setTimeout(() => {
      updateCollectionVariables(token, Number(collectionId), payload)
        .then(() => {
          savedRef.current = snapshot
        })
        .catch(() => toast.error('Could not save collection variables'))
    }, 500)

    return () => clearTimeout(timer)
  }, [globalHeaders, environments, collectionId, token])
}
