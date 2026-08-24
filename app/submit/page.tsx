"use client";

import { useState } from "react";

const KEY = "gdc:submissions";

export default function Submit() {
  const [form, setForm] = useState({
    name: "",
    organizer: "",
    url: "",
    deadline: "",
    city: "",
    desc: "",
  });
  const [done, setDone] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const arr = JSON.parse(localStorage.getItem(KEY) || "[]");
    arr.push({ ...form, at: new Date().toISOString() });
    localStorage.setItem(KEY, JSON.stringify(arr));
    setDone(true);
    setForm({ name: "", organizer: "", url: "", deadline: "", city: "", desc: "" });
  }

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-4">
      <h1 className="text-2xl font-bold">提交比赛</h1>
      <p className="text-sm text-black/50">
        发现我们没收录的广东 AI / Vibe Coding 比赛？填下面的表单，审核通过后会进入雷达。
        <br />
        （演示版：提交内容暂存在本机浏览器，用于展示「用户投稿」入口）
      </p>
      {done && (
        <div className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3">
          ✅ 已提交，感谢补充！（演示数据仅保存在本机）
        </div>
      )}
      <form
        onSubmit={submit}
        className="flex flex-col gap-3 bg-white rounded-2xl border border-black/5 p-5"
      >
        <Input
          label="比赛名称"
          value={form.name}
          onChange={(v) => setForm({ ...form, name: v })}
          required
        />
        <Input
          label="举办方"
          value={form.organizer}
          onChange={(v) => setForm({ ...form, organizer: v })}
          required
        />
        <Input
          label="官方链接"
          value={form.url}
          onChange={(v) => setForm({ ...form, url: v })}
          placeholder="https://"
        />
        <div className="flex gap-3">
          <Input
            label="报名截止"
            value={form.deadline}
            onChange={(v) => setForm({ ...form, deadline: v })}
            placeholder="2026-09-30"
            required
          />
          <Input
            label="城市"
            value={form.city}
            onChange={(v) => setForm({ ...form, city: v })}
            placeholder="广州 / 线上"
          />
        </div>
        <label className="text-sm text-black/60">
          简介
          <textarea
            value={form.desc}
            onChange={(e) => setForm({ ...form, desc: e.target.value })}
            className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10 text-sm h-24 focus:outline-none focus:border-emerald-500"
          />
        </label>
        <button
          type="submit"
          className="self-start px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm hover:bg-emerald-700"
        >
          提交
        </button>
      </form>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="text-sm text-black/60">
      {label}
      {required && <span className="text-red-400"> *</span>}
      <input
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-emerald-500"
      />
    </label>
  );
}
