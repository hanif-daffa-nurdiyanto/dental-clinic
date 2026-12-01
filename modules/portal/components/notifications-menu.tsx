"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { PortalIcon } from "@/shared/ui";
import { useNotifications } from "@/modules/notifications/hooks/use-notifications";

const NotificationsMenu = () => {
  const dialog = useRef<HTMLDialogElement>(null); const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false); const [page, setPage] = useState(1);
  const [position, setPosition] = useState({ left: 16, top: 64 });
  const { query, mark, ready, pending, error } = useNotifications(page); const router = useRouter();
  const titleId = useId(); const statusId = useId(); const unread = query.data?.unreadCount;
  const show = () => {
    const rect = trigger.current?.getBoundingClientRect(); if (!rect) return;
    const width = Math.min(420, window.innerWidth - 32);
    setPosition({ left: Math.max(16, Math.min(rect.right + 100 - width, window.innerWidth - width - 16)), top: Math.min(rect.bottom + 8, Math.max(16, window.innerHeight - 396)) });
    setOpen(true); dialog.current?.showModal(); void query.refetch();
  };
  const read = async (id: string, href: string) => {
    if (pending) return;
    try { await mark({ action: "read", id }); dialog.current?.close(); router.push(href); }
    catch { /* Keep the dialog and unread state until the server confirms. */ }
  };
  const readAll = async () => {
    if (!query.data || pending) return;
    try { await mark({ action: "read-all", through: query.data.snapshot }); }
    catch { /* The mutation error remains visible with a retry action. */ }
  };
  return (
    <>
      <button ref={trigger} type="button" disabled={!ready} aria-label="Notifications" aria-describedby={statusId} aria-haspopup="dialog" aria-expanded={open} onClick={show} className="relative flex size-10 shrink-0 items-center justify-center rounded-control border border-line focus-visible:shadow-focus disabled:opacity-60">
        <PortalIcon name="bell" />
        {unread !== undefined && unread > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 min-w-4 rounded-full bg-brand px-1 text-center text-[10px] text-on-brand">{unread > 99 ? "99+" : unread}</span>}
      </button>
      <span id={statusId} className="sr-only">{unread === undefined ? (query.isError ? "Notifications unavailable" : "Notifications loading") : `${unread} unread notifications`}</span>
      <dialog ref={dialog} aria-labelledby={titleId} onClose={() => setOpen(false)} onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.current?.close();
      }} style={{ left: position.left, top: position.top, maxHeight: `calc(100dvh - ${position.top + 16}px)` }} className="fixed m-0 w-[calc(100%-2rem)] max-w-105 overflow-y-auto rounded-card border border-line bg-surface p-0 text-foreground shadow-dialog backdrop:bg-brand/15 print:hidden">
        <div className="sticky top-0 z-10 flex min-h-14.5 flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4">
          <h2 id={titleId} className="text-heading-3">Notifications</h2>
          <button type="button" disabled={!query.data || unread === 0 || pending || query.isFetching} onClick={() => void readAll()} className="text-label-m text-brand-foreground hover:underline disabled:text-tertiary disabled:no-underline">{pending ? "Saving…" : "Mark all as read"}</button>
          <button type="button" aria-label="Close notifications" onClick={() => dialog.current?.close()} className="rounded-control px-1 text-secondary focus-visible:shadow-focus">×</button>
        </div>
        {!query.data && !query.isError && <div role="status" className="space-y-4 px-5 py-4 motion-safe:animate-pulse"><span className="sr-only">Loading notifications</span>{[1, 2, 3].map((id) => <div key={id} className="h-14 rounded-control bg-muted" />)}</div>}
        {(query.isError || error) && <div role="alert" className="space-y-2 px-5 py-3 text-body-s"><p>{error || "Could not refresh notifications."}</p><button type="button" disabled={query.isFetching || pending} onClick={() => void query.refetch()} className="text-brand-foreground underline">Reload notifications</button></div>}
        {query.data && <>
          {query.data.items.length === 0 && <p className="px-5 py-8 text-center text-secondary">You’re all caught up. No notifications yet.</p>}
          <ul aria-busy={query.isFetching || pending}>{query.data.items.map((item) => (
            <li key={item.id}><Link href={item.href} aria-disabled={pending} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); void read(item.id, item.href); }} className={`flex min-h-17 items-start gap-3 px-5 py-3 focus-visible:outline-2 focus-visible:outline-line-brand focus-visible:-outline-offset-2 ${item.readAt ? "bg-surface hover:bg-subtle" : "bg-brand-subtle hover:bg-brand-muted"}`}>
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-control ${item.readAt ? "bg-brand-subtle" : "bg-surface"}`}><Image src={`/notifications/${item.kind}.svg`} width={18} height={18} alt="" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-start justify-between gap-2"><span className="text-label-m">{item.title}</span><time dateTime={item.createdAt} className="shrink-0 pt-0.5 text-caption text-tertiary">{new Intl.DateTimeFormat("en-GB", { timeZone: query.data.timezone, day: "numeric", month: "short" }).format(new Date(item.createdAt))}</time></span><span className="mt-1 block wrap-break-word text-body-s text-secondary">{item.description}</span>{!item.readAt && <span className="sr-only">Unread</span>}</span>
            </Link></li>
          ))}</ul>
          {query.data.pages > 1 && <nav aria-label="Notification pages" className="flex items-center justify-between gap-3 px-5 py-3 text-body-s"><button type="button" disabled={query.data.page <= 1 || pending || query.isFetching} onClick={() => setPage(query.data!.page - 1)} className="text-brand-foreground disabled:text-disabled">Previous</button><span>{query.data.page} / {query.data.pages}</span><button type="button" disabled={query.data.page >= query.data.pages || pending || query.isFetching} onClick={() => setPage(query.data!.page + 1)} className="text-brand-foreground disabled:text-disabled">Next</button></nav>}
        </>}
        <div className="sticky bottom-0 bg-surface"><Link href="/settings#reminders" onClick={() => dialog.current?.close()} className="flex min-h-12 items-center justify-center px-5 py-3 text-label-m text-brand-foreground hover:bg-subtle">Reminder settings</Link></div>
        <span role="status" className="sr-only">{unread !== undefined && `${unread} unread notifications`}</span>
      </dialog>
    </>
  );
};
export { NotificationsMenu };
