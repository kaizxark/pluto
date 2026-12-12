"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Send, ThumbsUp, Trash2 } from "lucide-react";
import {
  addTrackComment,
  deleteTrackComment,
  getPlutoPreferences,
  getTrackComments,
  toggleTrackCommentLike,
  type TrackComment,
} from "@/lib/library-storage";

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export default function MusicComments({
  trackKey,
  title,
}: {
  trackKey: string;
  title: string;
}) {
  const [comments, setComments] = useState<TrackComment[]>([]);
  const [draft, setDraft] = useState("");
  const [authorName, setAuthorName] = useState("Listener");

  useEffect(() => {
    const t = window.setTimeout(() => {
      setComments(getTrackComments(trackKey));
      const prefs = getPlutoPreferences();
      setAuthorName(prefs.displayName || "Listener");
    }, 0);
    return () => window.clearTimeout(t);
  }, [trackKey]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const next = addTrackComment(trackKey, authorName, draft);
    setComments(next);
    setDraft("");
  };

  return (
    <section
      aria-label="Track Notes & Comments"
      className="apple-glass space-y-4 rounded-2xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-4 w-4 text-[#d9f45f]" />
          <h2 className="text-sm sm:text-base font-semibold text-[#f8fafc]">
            Listener Notes
          </h2>
          <span className="apple-glass-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#d9f45f]">
            {comments.length}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Write a note or timestamp reaction on ${title}...`}
          maxLength={600}
          rows={2}
          className="apple-glass-input w-full resize-none rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm text-[#f8fafc] placeholder-white/40 focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-white/45">
            Posting as {authorName}
          </span>
          <button
            type="submit"
            disabled={!draft.trim()}
            className="mw-interactive apple-glass-cta inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Post</span>
          </button>
        </div>
      </form>

      {comments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] px-4 py-6 text-center">
          <p className="text-xs sm:text-sm font-medium text-white/70">
            No notes on this track yet.
          </p>
          <p className="mt-1 text-[11px] text-white/45">
            Save your thoughts or favorite lyric line here.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5 pt-1">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-xs font-bold text-[#d9f45f] ring-1 ring-white/15">
                {c.author.charAt(0).toUpperCase()}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#f8fafc]">
                    {c.author}
                  </span>
                  <span className="text-[11px] text-white/45">
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs sm:text-sm leading-relaxed text-white/90">
                  {c.body}
                </p>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-white/60">
                  <button
                    type="button"
                    onClick={() => setComments(toggleTrackCommentLike(trackKey, c.id))}
                    className={`mw-interactive inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
                      c.liked
                        ? "bg-[#d9f45f]/20 text-[#d9f45f]"
                        : "hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span>{c.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComments(deleteTrackComment(trackKey, c.id))}
                    className="mw-interactive inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-rose-300/80 hover:bg-rose-500/15 hover:text-rose-200"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
