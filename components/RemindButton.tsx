"use client";

import { useEffect, useState } from "react";

const KEY = "gdc:collections";

export default function RemindButton({
  id,
  name,
  deadline,
}: {
  id: string;
  name: string;
  deadline: string;
}) {
  const [remind, setRemind] = useState(false);
  const [notif, setNotif] = useState(false);

  useEffect(() => {
    try {
      const items: any[] = JSON.parse(localStorage.getItem(KEY) || "[]");
      const it = items.find((i) => i.id === id);
      setRemind(!!it?.remind);
    } catch {
      /* ignore */
    }
    setNotif(
      typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
    );
  }, [id]);

  async function toggle() {
    let granted = notif;
    if (
      !granted &&
      typeof window !== "undefined" &&
      "Notification" in window
    ) {
      const p = await Notification.requestPermission();
      granted = p === "granted";
      setNotif(granted);
    }
    const items: any[] = JSON.parse(localStorage.getItem(KEY) || "[]");
    const idx = items.findIndex((i) => i.id === id);
    const nextRemind = !remind;
    if (idx >= 0) items[idx].remind = nextRemind;
    else
      items.push({
        id,
        name,
        deadline,
        city: "",
        online: false,
        category: "",
        remind: nextRemind,
      });
    localStorage.setItem(KEY, JSON.stringify(items));
    setRemind(nextRemind);
    if (granted) {
      new Notification("已开启提醒", {
        body: `将在「${name}」报名截止前提醒你（${deadline}）`,
      });
    }
    window.dispatchEvent(new Event("gdc:collections-changed"));
  }

  return (
    <button
      onClick={toggle}
      className={`self-start text-sm px-4 py-2 rounded-xl border transition ${
        remind
          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
          : "border-black/15 text-black/60 hover:border-emerald-400"
      }`}
    >
      {remind ? "🔔 已开启截止提醒" : "🔕 开启截止提醒"}
    </button>
  );
}
