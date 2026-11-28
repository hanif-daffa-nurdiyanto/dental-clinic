"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { PortalIcon } from "@/shared/ui";
import { notifications } from "../data/notifications-data";

const NotificationsMenu = () => {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState<string[]>(
    notifications.filter((item) => item.unread).map((item) => item.id),
  );
  const [position, setPosition] = useState({ left: 16, top: 64 });
  const titleId = useId();
  const statusId = useId();
  const show = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(420, window.innerWidth - 32);
    setPosition({
      left: Math.max(
        16,
        Math.min(rect.right + 100 - width, window.innerWidth - width - 16),
      ),
      top: Math.min(rect.bottom + 8, Math.max(16, window.innerHeight - 396)),
    });
    setOpen(true);
    dialog.current?.showModal();
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label="Notifications"
        aria-describedby={statusId}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={show}
        className="flex size-10 shrink-0 items-center justify-center rounded-control border border-line focus-visible:shadow-focus"
      >
        <PortalIcon name="bell" />
      </button>
      <span id={statusId} className="sr-only">
        {unread.length} unread notifications
      </span>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            dialog.current?.close();
        }}
        style={{
          left: position.left,
          top: position.top,
          maxHeight: `calc(100dvh - ${position.top + 16}px)`,
        }}
        className="fixed m-0 w-[calc(100%-2rem)] max-w-105 overflow-y-auto rounded-card border border-line bg-surface p-0 text-foreground shadow-dialog backdrop:bg-brand/15 print:hidden"
      >
        <div className="sticky top-0 z-10 flex min-h-14.5 items-center justify-between gap-4 bg-surface px-5 py-4">
          <h2 id={titleId} className="text-heading-3">
            Notifications
          </h2>
          <button
            type="button"
            disabled={unread.length === 0}
            onClick={() => setUnread([])}
            className="text-label-m text-brand-foreground hover:underline disabled:text-tertiary disabled:no-underline"
          >
            Mark all as read
          </button>
        </div>
        <ul>
          {notifications.map((item) => {
            const isUnread = unread.includes(item.id);
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={() => {
                    setUnread((current) =>
                      current.filter((id) => id !== item.id),
                    );
                    dialog.current?.close();
                  }}
                  className={`flex min-h-17 items-start gap-3 px-5 py-3 focus-visible:outline-2 focus-visible:outline-line-brand focus-visible:-outline-offset-2 ${isUnread ? "bg-brand-subtle hover:bg-brand-muted" : "bg-surface hover:bg-subtle"}`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-control ${isUnread ? "bg-surface" : "bg-brand-subtle"}`}
                  >
                    <Image
                      src={`/notifications/${item.id}.svg`}
                      width={18}
                      height={18}
                      alt=""
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-label-m">{item.title}</span>
                      <span className="shrink-0 pt-0.5 text-caption text-tertiary">
                        {item.time}
                      </span>
                    </span>
                    <span className="mt-1 block text-body-s text-secondary">
                      {item.description}
                    </span>
                    {isUnread && <span className="sr-only">Unread</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="sticky bottom-0 bg-surface">
          <Link
            href="/settings#reminders"
            onClick={() => dialog.current?.close()}
            className="flex min-h-12 items-center justify-center px-5 py-3 text-label-m text-brand-foreground hover:bg-subtle"
          >
            Reminder settings
          </Link>
        </div>
        <span role="status" className="sr-only">
          {unread.length === 0
            ? "All notifications marked as read"
            : `${unread.length} unread notifications`}
        </span>
      </dialog>
    </>
  );
};

export { NotificationsMenu };
