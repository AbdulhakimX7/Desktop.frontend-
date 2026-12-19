import { useState } from "react";
import { useApi } from "../api.js";
import { ErrorBox, KIND_NAMES, Skeleton } from "../ui.jsx";
import { MoveList } from "./Dashboard.jsx";

export default function Movements() {
  const [kind, setKind] = useState("");
  const { data, error, loading } = useApi(`/movements/${kind ? `?kind=${kind}` : ""}`);
  return (
    <>
      <ErrorBox>{error}</ErrorBox>
      <div className="card">
        <div className="seg wrap">
          <button className={kind === "" ? "on" : ""} onClick={() => setKind("")}>Hammasi</button>
          {Object.entries(KIND_NAMES).map(([k, name]) => (
            <button key={k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}>{name}</button>
          ))}
        </div>
        {loading ? <Skeleton /> : <MoveList items={data} empty="Hali harakat yo'q" />}
      </div>
    </>
  );
}
