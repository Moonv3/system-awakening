"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  Check,
  Database,
  Download,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { BACKUP_MAX_BYTES, parseBackup } from "@/lib/backup";
import { todayISO } from "@/lib/date";
import {
  ENVIRONMENT_PRESET,
  EQUIPMENT,
  ENVIRONMENT_LABEL,
  MODE_LABEL,
} from "@/lib/exercise-library";
import { rankForXp, rankProgress } from "@/lib/engine/rank";
import { totalXp } from "@/lib/engine/xp";
import { useSystemData } from "@/lib/store/useSystemData";
import { useSystemStore } from "@/lib/store/useSystemStore";
import type { Environment, EquipmentId, Mode } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";

const MODES: Mode[] = ["CALISTHENICS", "GYM", "HYBRID"];
const ENVIRONMENTS: Environment[] = ["HOME", "INDOOR_GYM", "OUTDOOR_GYM"];
const SELECTABLE_EQUIPMENT = EQUIPMENT.filter((item) => item.id !== "none");

interface BackupNotice {
  tone: "ok" | "danger";
  text: string;
}

interface PendingImport {
  raw: string;
  fileName: string;
  summary: string;
}

export default function SettingsPage() {
  // Importing a backup replaces the profile; remounting the form re-seeds its
  // local inputs from the restored data instead of keeping stale values.
  const [revision, setRevision] = useState(0);
  const [backupNotice, setBackupNotice] = useState<BackupNotice | null>(null);

  return (
    <SettingsContent
      key={revision}
      backupNotice={backupNotice}
      onBackupNotice={setBackupNotice}
      onRestored={() => setRevision((value) => value + 1)}
    />
  );
}

interface SettingsContentProps {
  backupNotice: BackupNotice | null;
  onBackupNotice: (notice: BackupNotice | null) => void;
  onRestored: () => void;
}

function SettingsContent({
  backupNotice,
  onBackupNotice,
  onRestored,
}: SettingsContentProps) {
  const data = useSystemData();
  const profile = data.profile;
  const today = todayISO();

  const updateProfile = useSystemStore((state) => state.updateProfile);
  const toggleEquipment = useSystemStore((state) => state.toggleEquipment);
  const setTargets = useSystemStore((state) => state.setTargets);
  const loadDemo = useSystemStore((state) => state.loadDemo);
  const resetAll = useSystemStore((state) => state.resetAll);
  const exportBackup = useSystemStore((state) => state.exportBackup);
  const importBackup = useSystemStore((state) => state.importBackup);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  // Identity form
  const [name, setName] = useState(profile.name);
  const [bodyweightKg, setBodyweightKg] = useState(String(profile.bodyweightKg));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [identitySaved, setIdentitySaved] = useState(false);

  // Targets form
  const [kcal, setKcal] = useState(String(profile.targets.kcal));
  const [protein, setProtein] = useState(String(profile.targets.protein));
  const [carbs, setCarbs] = useState(String(profile.targets.carbs));
  const [fat, setFat] = useState(String(profile.targets.fat));
  const [waterMl, setWaterMl] = useState(String(profile.targets.waterMl));
  const [sleepHours, setSleepHours] = useState(
    String(Math.round((profile.targets.sleepMin / 60) * 10) / 10),
  );
  const [targetsSaved, setTargetsSaved] = useState(false);

  // Arc form
  const [arcName, setArcName] = useState(profile.arc.name);
  const [arcWeeks, setArcWeeks] = useState(String(profile.arc.weeks));
  const [bossTarget, setBossTarget] = useState(profile.arc.bossTarget);
  const [arcSaved, setArcSaved] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const [demoLoaded, setDemoLoaded] = useState(false);

  const xp = totalXp(data, today);
  const rank = rankProgress(xp);
  const sessionsCount = data.sessions.filter((session) => session.completed).length;

  function saveIdentity() {
    updateProfile({
      name: name.trim() || "Hunter",
      bodyweightKg: Math.max(30, Math.min(250, Number(bodyweightKg) || profile.bodyweightKg)),
      heightCm: Math.max(120, Math.min(230, Number(heightCm) || profile.heightCm)),
    });
    setIdentitySaved(true);
  }

  function saveTargets() {
    setTargets({
      kcal: Math.max(800, Number(kcal) || profile.targets.kcal),
      protein: Math.max(30, Number(protein) || profile.targets.protein),
      carbs: Math.max(0, Number(carbs) || profile.targets.carbs),
      fat: Math.max(0, Number(fat) || profile.targets.fat),
      waterMl: Math.max(500, Number(waterMl) || profile.targets.waterMl),
      sleepMin: Math.max(240, Math.round((Number(sleepHours) || 7.5) * 60)),
    });
    setTargetsSaved(true);
  }

  function saveArc() {
    updateProfile({
      arc: {
        ...profile.arc,
        name: arcName.trim() || profile.arc.name,
        weeks: Math.max(1, Math.min(16, Math.round(Number(arcWeeks) || profile.arc.weeks))),
        bossTarget: bossTarget.trim() || profile.arc.bossTarget,
      },
    });
    setArcSaved(true);
  }

  function changeEnvironment(environment: Environment) {
    updateProfile({ environment, equipment: [...ENVIRONMENT_PRESET[environment]] });
  }

  function handleExportBackup() {
    const json = exportBackup();
    const fileName = `system-awakening-backup-${today}.json`;
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onBackupNotice({
      tone: "ok",
      text: `Backup diekspor: ${fileName} — ${sessionsCount} sesi, ${data.sleep.length} log tidur, ${data.nutrition.length} hari nutrisi.`,
    });
  }

  async function handlePickBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > BACKUP_MAX_BYTES) {
      setPendingImport(null);
      onBackupNotice({
        tone: "danger",
        text: "File terlalu besar (maks 2 MB). Pastikan itu file backup System Awakening.",
      });
      return;
    }
    let raw: string;
    try {
      raw = await file.text();
    } catch {
      setPendingImport(null);
      onBackupNotice({
        tone: "danger",
        text: "File tidak bisa dibaca. Coba pilih ulang file backup.",
      });
      return;
    }
    const parsed = parseBackup(raw);
    if (!parsed.ok) {
      setPendingImport(null);
      onBackupNotice({ tone: "danger", text: `Impor gagal — ${parsed.error}` });
      return;
    }
    const importedXp = totalXp(parsed.data, today);
    const summary = `${parsed.data.profile.name} · Rank ${rankForXp(importedXp).rank} (${importedXp.toLocaleString("id-ID")} XP) · ${parsed.data.sessions.length} sesi · ${parsed.data.sleep.length} log tidur · ${parsed.data.nutrition.length} hari nutrisi`;
    onBackupNotice(null);
    setPendingImport({ raw, fileName: file.name, summary });
  }

  function confirmImport() {
    if (!pendingImport) return;
    const result = importBackup(pendingImport.raw);
    if (!result.ok) {
      setPendingImport(null);
      onBackupNotice({ tone: "danger", text: `Impor gagal — ${result.error}` });
      return;
    }
    onBackupNotice({
      tone: "ok",
      text: `Backup dipulihkan: ${pendingImport.summary}.`,
    });
    setPendingImport(null);
    onRestored();
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <div className="hud-label text-system">SYSTEM CONFIG</div>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.06em] text-fg sm:text-[28px]">
          Pengaturan Hunter
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="space-y-4 lg:col-span-7 lg:space-y-5">
          <Panel kicker="IDENTITAS" title="Profil Hunter" accent="system">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block sm:col-span-3">
                <span className="hud-label text-faint">Nama Hunter</span>
                <input
                  value={name}
                  onChange={(event) => {
                    setIdentitySaved(false);
                    setName(event.target.value);
                  }}
                  maxLength={24}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 text-sm text-fg focus:border-system"
                />
              </label>
              <label className="block">
                <span className="hud-label text-faint">Berat badan (kg)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={30}
                  max={250}
                  step={0.5}
                  value={bodyweightKg}
                  onChange={(event) => {
                    setIdentitySaved(false);
                    setBodyweightKg(event.target.value);
                  }}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-sm tabular-nums text-fg focus:border-system"
                />
              </label>
              <label className="block">
                <span className="hud-label text-faint">Tinggi (cm)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={120}
                  max={230}
                  value={heightCm}
                  onChange={(event) => {
                    setIdentitySaved(false);
                    setHeightCm(event.target.value);
                  }}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-sm tabular-nums text-fg focus:border-system"
                />
              </label>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Button variant="outline" onClick={saveIdentity}>
                <Save size={13} aria-hidden /> Simpan Identitas
              </Button>
              {identitySaved && (
                <span className="rise-in inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ok">
                  <Check size={13} aria-hidden /> Tersimpan
                </span>
              )}
            </div>
          </Panel>

          <Panel kicker="TRAINING PROFILE" title="Mode, Lingkungan & Alat" accent="rank">
            <div>
              <div className="hud-label text-faint">Mode default</div>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Mode default">
                {MODES.map((mode) => {
                  const active = profile.mode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateProfile({ mode })}
                      aria-pressed={active}
                      className={`h-9 rounded-md border px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors duration-150 ${
                        active
                          ? "border-system/60 bg-system/10 text-system"
                          : "border-hairline bg-panel-2 text-muted hover:border-hairline-strong hover:text-fg"
                      }`}
                    >
                      {MODE_LABEL[mode]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                Mode default dipakai saat memulai sesi baru. Di Gym Logger kamu tetap bisa mengganti
                mode untuk sesi tertentu saja.
              </p>
            </div>

            <div className="mt-4 border-t border-hairline pt-4">
              <div className="hud-label text-faint">Lingkungan latihan</div>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Lingkungan latihan">
                {ENVIRONMENTS.map((environment) => {
                  const active = profile.environment === environment;
                  return (
                    <button
                      key={environment}
                      type="button"
                      onClick={() => changeEnvironment(environment)}
                      aria-pressed={active}
                      className={`h-9 rounded-md border px-3.5 font-display text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors duration-150 ${
                        active
                          ? "border-system/60 bg-system/10 text-system"
                          : "border-hairline bg-panel-2 text-muted hover:border-hairline-strong hover:text-fg"
                      }`}
                    >
                      {ENVIRONMENT_LABEL[environment]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                Mengganti lingkungan akan memuat ulang daftar alat ke preset lingkungan tersebut.
              </p>
            </div>

            <div className="mt-4 border-t border-hairline pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="hud-label text-faint">Alat yang dimiliki</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                  {profile.equipment.filter((id) => id !== "none").length} alat
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SELECTABLE_EQUIPMENT.map((item) => {
                  const owned = profile.equipment.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleEquipment(item.id as EquipmentId)}
                      aria-pressed={owned}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] transition-colors duration-150 ${
                        owned
                          ? "border-system/60 bg-system/10 text-system"
                          : "border-hairline bg-panel-2 text-faint hover:border-hairline-strong hover:text-muted"
                      }`}
                    >
                      <span className="font-display text-[10px] font-semibold tracking-[0.08em] opacity-70">
                        {item.short}
                      </span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Panel>

          <Panel kicker="NUTRISI & TIDUR" title="Target Harian" accent="ok">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(
                [
                  ["Kalori (kkal)", kcal, setKcal],
                  ["Protein (g)", protein, setProtein],
                  ["Karbo (g)", carbs, setCarbs],
                  ["Lemak (g)", fat, setFat],
                  ["Air (ml)", waterMl, setWaterMl],
                  ["Tidur (jam)", sleepHours, setSleepHours],
                ] as const
              ).map(([label, value, setter]) => (
                <label key={label} className="block">
                  <span className="hud-label text-faint">{label}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={value}
                    onChange={(event) => {
                      setTargetsSaved(false);
                      setter(event.target.value);
                    }}
                    className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-sm tabular-nums text-fg focus:border-system"
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Button variant="outline" onClick={saveTargets}>
                <Save size={13} aria-hidden /> Simpan Target
              </Button>
              {targetsSaved && (
                <span className="rise-in inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ok">
                  <Check size={13} aria-hidden /> Tersimpan — quest & stat dihitung ulang
                </span>
              )}
            </div>
          </Panel>
        </div>

        <div className="space-y-4 lg:col-span-5 lg:space-y-5">
          <Panel kicker="ACTIVE ARC" title="Program Arc" accent="rank">
            <div className="space-y-3">
              <label className="block">
                <span className="hud-label text-faint">Nama Arc</span>
                <input
                  value={arcName}
                  onChange={(event) => {
                    setArcSaved(false);
                    setArcName(event.target.value);
                  }}
                  maxLength={40}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 text-sm text-fg focus:border-system"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="hud-label text-faint">Durasi (minggu)</span>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={arcWeeks}
                    onChange={(event) => {
                      setArcSaved(false);
                      setArcWeeks(event.target.value);
                    }}
                    className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 font-mono text-sm tabular-nums text-fg focus:border-system"
                  />
                </label>
                <div>
                  <span className="hud-label text-faint">Mulai</span>
                  <div className="mt-1.5 flex h-10 items-center rounded-md border border-hairline bg-panel-2 px-3 font-mono text-xs tabular-nums text-muted">
                    {profile.arc.startedAt}
                  </div>
                </div>
              </div>
              <label className="block">
                <span className="hud-label text-faint">Boss milestone</span>
                <input
                  value={bossTarget}
                  onChange={(event) => {
                    setArcSaved(false);
                    setBossTarget(event.target.value);
                  }}
                  maxLength={80}
                  className="mt-1.5 h-10 w-full rounded-md border border-hairline bg-canvas/60 px-3 text-sm text-fg focus:border-system"
                />
              </label>
              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={saveArc}>
                  <Save size={13} aria-hidden /> Simpan Arc
                </Button>
                {arcSaved && (
                  <span className="rise-in inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ok">
                    <Check size={13} aria-hidden /> Tersimpan
                  </span>
                )}
              </div>
            </div>
          </Panel>

          <Panel kicker="DATA LOKAL" title="Penyimpanan & Reset" accent="warn">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Total XP</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-system">
                  {xp.toLocaleString("id-ID")}
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Rank</div>
                <div className="mt-1 font-mono text-base font-semibold text-rank">
                  {rank.current.rank}
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-panel-2 px-3 py-2.5">
                <div className="hud-label text-faint">Sesi</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-fg">
                  {sessionsCount}
                </div>
              </div>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Semua data tersimpan di localStorage browser ini — tidak ada server, tidak ada akun.{" "}
              {data.sleep.length} log tidur · {data.nutrition.length} hari nutrisi ·{" "}
              {data.sessions.length} sesi.
            </p>

            <div className="mt-4 border-t border-hairline pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="hud-label text-faint">Backup & Pemulihan</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-faint">
                  JSON · lokal
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted">
                Ekspor seluruh data (profil, sesi, tidur, nutrisi, quest, arc) ke satu file JSON,
                atau pulihkan backup di perangkat lain.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={handleExportBackup} className="w-full">
                  <Download size={13} aria-hidden /> Ekspor Backup
                </Button>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <Upload size={13} aria-hidden /> Impor Backup
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  aria-label="Pilih file backup JSON"
                  onChange={handlePickBackup}
                />
              </div>

              {pendingImport && (
                <div className="rise-in mt-3 rounded-[3px] border border-warn/35 bg-warn/[0.06] p-3 text-[11px] leading-relaxed">
                  <div className="hud-label break-all text-warn">
                    KONFIRMASI IMPOR · {pendingImport.fileName}
                  </div>
                  <p className="mt-1 text-fg/90">{pendingImport.summary}</p>
                  <p className="mt-1 text-muted">
                    Impor akan mengganti semua data di browser ini dengan isi backup.
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <Button variant="warning" size="sm" onClick={confirmImport}>
                      <Check size={13} aria-hidden /> Pulihkan Data
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setPendingImport(null)}>
                      Batal
                    </Button>
                  </div>
                </div>
              )}

              {backupNotice && (
                <p
                  role="status"
                  className={`rise-in mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed ${
                    backupNotice.tone === "danger" ? "text-rose-300" : "text-ok"
                  }`}
                >
                  {backupNotice.tone === "danger" ? (
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden />
                  ) : (
                    <Check size={13} className="mt-0.5 shrink-0" aria-hidden />
                  )}
                  <span>{backupNotice.text}</span>
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2.5 border-t border-hairline pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  loadDemo();
                  setDemoLoaded(true);
                  setConfirmReset(false);
                }}
                className="w-full"
              >
                <RefreshCw size={13} aria-hidden /> Muat Ulang Data Demo 14 Hari
              </Button>
              {demoLoaded && (
                <p className="rise-in flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ok">
                  <Database size={12} aria-hidden /> Data demo dimuat ulang
                </p>
              )}

              {!confirmReset ? (
                <Button variant="danger" onClick={() => setConfirmReset(true)} className="w-full">
                  <Trash2 size={13} aria-hidden /> Reset Semua Data
                </Button>
              ) : (
                <div className="rounded-[3px] border border-danger/35 bg-danger/[0.06] p-3">
                  <div className="flex items-start gap-2 text-[11px] leading-relaxed text-rose-100/90">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-danger" aria-hidden />
                    Semua sesi, log tidur, nutrisi, XP, dan rank akan dihapus dan kamu kembali ke
                    layar awal. Tidak bisa dibatalkan.
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button variant="danger" size="sm" onClick={resetAll}>
                      <ShieldAlert size={13} aria-hidden /> Ya, Reset Sekarang
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                      Batal
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
