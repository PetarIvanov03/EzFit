import { useEffect, useEffectEvent } from "react"

// history.back() called from here reports itself a moment later, exactly like a tap on Back.
// This listener is the first one, so the others can ask whose step it was.
let ownSteps = 0
let isOwnStep = false

window.addEventListener("popstate", () => {
  isOwnStep = ownSteps > 0
  if (isOwnStep) ownSteps -= 1
})

/** The phone's Back closes what is open first, and only then leaves the screen. */
export function useBackToClose(onClose: () => void) {
  const close = useEffectEvent(onClose)

  useEffect(() => {
    let isClosedByBack = false
    history.pushState({ ...history.state, isOpen: true }, "")

    const onBack = () => {
      if (isOwnStep) return
      isClosedByBack = true
      close()
    }
    window.addEventListener("popstate", onBack)

    return () => {
      window.removeEventListener("popstate", onBack)
      if (isClosedByBack) return
      ownSteps += 1
      history.back()
    }
  }, [])
}
