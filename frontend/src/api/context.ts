import { createContext, useContext } from "react"
import type { Api } from "@/api/types"
import { serverApi } from "@/api/server"

export const ApiContext = createContext<Api>(serverApi)

export const useApi = () => useContext(ApiContext)
