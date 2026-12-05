import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * After moving to another page, put focus on its main heading, as a normal page load would. Screen readers
 * then say where the person is, and the keyboard starts at the new content. (The tab title is the same on
 * every page, so the heading is what announces the page.) Not on first load.
 */
export function useRouteFocus(skip: string[] = []) {
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    if (skip.includes(pathname)) return
    const main = document.querySelector<HTMLElement>('main')
    if (!main) return
    const focus = (el: HTMLElement) => {
      el.setAttribute('tabindex', '-1')
      el.focus({ preventScroll: true })
    }
    window.scrollTo?.(0, 0)
    const heading = main.querySelector<HTMLElement>('h1')
    if (heading) return focus(heading)
    // The page is still loading its data: hold focus on the content, then move to the heading when it arrives.
    focus(main)
    const watch = new MutationObserver(() => {
      const late = main.querySelector<HTMLElement>('h1')
      if (!late) return
      watch.disconnect()
      if (document.activeElement === main) focus(late)
    })
    watch.observe(main, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
}
