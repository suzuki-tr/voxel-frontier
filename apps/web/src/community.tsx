import { useEffect, useRef, useState } from "react";
import {
  type Command,
  type Social,
  skins,
  roles,
} from "../../../packages/protocol/social";
export function Community({
  state,
  id,
  send,
  profile,
  save,
  chat,
}: {
  state: Social;
  id: string;
  send: (c: Command) => void;
  profile: Extract<Command, { action: "profile" }>;
  save: (c: Extract<Command, { action: "profile" }>) => void;
  chat: boolean;
}) {
  const [name, setName] = useState(profile.name),
    [skin, setSkin] = useState(profile.skin),
    [text, write] = useState(""),
    [title, rename] = useState(state.title);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [state.messages, chat]);
  const owner = state.members.find((p) => p.id === id)?.role === "owner";
  if (chat)
    return (
      <>
        <div ref={log} className="log" role="log">
          {!state.messages.length && (
            <p>この島にいる人にメッセージを送れます。</p>
          )}
          {state.messages.map((m) => (
            <p key={m.seq}>
              <strong>{m.name}</strong> {m.body}
            </p>
          ))}
        </div>
        <form
          className="line"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) {
              send({ action: "chat", text });
              write("");
            }
          }}
        >
          <input
            aria-label="メッセージ"
            placeholder="メッセージを入力"
            value={text}
            maxLength={120}
            onChange={(e) => write(e.target.value)}
          />
          <button disabled={!text.trim()}>送信</button>
        </form>
        <p>直近30件が保存され、後から参加した人にも表示されます。</p>
      </>
    );
  return (
    <div className="community">
      <h3>プロフィール</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const c = { ...profile, name: name.trim(), skin };
          save(c);
          send(c);
        }}
      >
        <div className="line">
          <input
            aria-label="ニックネーム"
            value={name}
            maxLength={12}
            onChange={(e) => setName(e.target.value)}
          />
          <button disabled={!name.trim()}>保存</button>
        </div>
        <div className="skins">
          {skins.map((c, i) => (
            <button
              type="button"
              aria-label={"スキン" + (i + 1)}
              aria-pressed={skin === i}
              key={c}
              style={{ background: c }}
              onClick={() => setSkin(i)}
            >
              {skin === i ? "✓" : ""}
            </button>
          ))}
        </div>
      </form>
      <h3>参加者　{state.members.length}/8</h3>
      {state.members.map((m) => (
        <div key={m.id} className="person">
          <i style={{ background: skins[m.skin] }} />
          {m.name}
          {m.id === id ? "（自分）" : ""}
          {owner && m.role !== "owner" ? (
            <select
              aria-label={m.name + "の権限"}
              value={m.role}
              onChange={(e) =>
                send({
                  action: "role",
                  id: m.id,
                  role: e.target.value as "editor" | "viewer",
                })
              }
            >
              <option value="viewer">見学者</option>
              <option value="editor">編集者</option>
            </select>
          ) : (
            <small>{roles[m.role]}</small>
          )}
        </div>
      ))}
      {owner && (
        <>
          <h3>島の名前</h3>
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              send({ action: "rename", text: title });
            }}
          >
            <input
              placeholder="島の名前"
              aria-label="島の名前"
              value={title}
              maxLength={20}
              onChange={(e) => rename(e.target.value)}
            />
            <button disabled={!title.trim()}>変更</button>
          </form>
          <p>
            管理権限はこのブラウザに保存されます。サイトデータを消すと復元できません。
          </p>
        </>
      )}
    </div>
  );
}
