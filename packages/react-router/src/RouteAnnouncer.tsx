'use client'

import * as React from 'react'
import { useRouter } from './useRouter'
import { useLayoutEffect, useStableCallback } from './utils'
import type { CSSProperties } from 'react'
import type {
  AnyRouter,
  RegisteredRouter,
  RouterEvents,
} from '@tanstack/router-core'

export interface RouteAnnouncerContext<
  TRouter extends AnyRouter = RegisteredRouter,
> {
  router: TRouter
  event: RouterEvents['onRendered']
}

export interface RouteAnnouncerProps<
  TRouter extends AnyRouter = RegisteredRouter,
> {
  /**
   * Controls whether the initial rendered location should be announced.
   *
   * Defaults to `false` so the announcer only reports client-side navigations.
   */
  announceOnLoad?: boolean
  /**
   * Controls which rendered route changes should be announced.
   *
   * Defaults to pathname changes only. Search-only and hash-only changes are
   * ignored unless an application opts into them.
   */
  shouldAnnounce?: (context: RouteAnnouncerContext<TRouter>) => boolean
  /**
   * Returns the text written to the live region for a rendered route change.
   *
   * Return `null`, `undefined`, or an empty string to skip an announcement.
   */
  getAnnouncement?: (
    context: RouteAnnouncerContext<TRouter>,
  ) => string | null | undefined
  /**
   * Overrides the DOM id for the persistent live region.
   */
  id?: string
}

const visuallyHiddenStyle: CSSProperties = {
  border: 0,
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: '1px',
  margin: '-1px',
  overflow: 'hidden',
  padding: 0,
  position: 'absolute',
  whiteSpace: 'nowrap',
  width: '1px',
}

function defaultShouldAnnounce<TRouter extends AnyRouter>({
  event,
}: RouteAnnouncerContext<TRouter>) {
  return event.pathChanged
}

function defaultGetAnnouncement<TRouter extends AnyRouter>({
  event,
}: RouteAnnouncerContext<TRouter>) {
  if (typeof document !== 'undefined' && document.title) {
    return `Navigated to ${document.title} (${event.toLocation.pathname})`
  }

  return `Navigated to ${event.toLocation.pathname}`
}

export function RouteAnnouncer<TRouter extends AnyRouter = RegisteredRouter>({
  announceOnLoad = false,
  shouldAnnounce = defaultShouldAnnounce,
  getAnnouncement = defaultGetAnnouncement,
  id = 'tanstack-router-route-announcer',
}: RouteAnnouncerProps<TRouter>) {
  const router = useRouter() as TRouter
  const [announcement, setAnnouncement] = React.useState('')
  const hasRenderedRef = React.useRef(false)
  const getAnnouncementStable = useStableCallback(getAnnouncement)
  const shouldAnnounceStable = useStableCallback(shouldAnnounce)

  useLayoutEffect(() => {
    return router.subscribe('onRendered', (event) => {
      const context = { router, event }

      if (!hasRenderedRef.current) {
        hasRenderedRef.current = true

        if (!announceOnLoad) {
          return
        }
      }

      if (!shouldAnnounceStable(context)) {
        return
      }

      const nextAnnouncement = getAnnouncementStable(context)

      if (!nextAnnouncement) {
        return
      }

      setAnnouncement(nextAnnouncement)
    })
  }, [announceOnLoad, getAnnouncementStable, router, shouldAnnounceStable])

  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      style={visuallyHiddenStyle}
    >
      {announcement}
    </div>
  )
}
