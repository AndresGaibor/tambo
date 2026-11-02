import type { CSSProperties } from "react";
import { Activity, Cpu, HardDrive } from "lucide-react";
import type { MachineStats } from "../../server/stats";
import { fmtBytes, fmtCpu } from "../lib/format";
import styles from "./MachineMetrics.module.css";

export function MachineMetrics({
  machine,
  cpuPath,
  ramPath,
  loadPath,
  cpuPercent,
  ramPercent,
  loadPercent,
  cpuColor,
  ramColor,
  loadColor,
  totalServiceCpu,
  totalServiceMem,
}: {
  machine: MachineStats;
  cpuPath: string;
  ramPath: string;
  loadPath: string;
  cpuPercent: number;
  ramPercent: number;
  loadPercent: number;
  cpuColor: string;
  ramColor: string;
  loadColor: string;
  totalServiceCpu: number;
  totalServiceMem: number;
}) {
  return (
    <div className={styles.metrics}>
      <div className={styles.metricCard} style={{ "--metric-color": cpuColor } as CSSProperties}>
        <div className={styles.metricHeader}>
          <div className={styles.metricLabel}>
            <Cpu size={14} strokeWidth={1.75} />
            <span>CPU</span>
          </div>
          <span className={styles.metricValue} style={{ color: cpuColor }}>
            {fmtCpu(machine.cpuPercent)}%
          </span>
        </div>
        <div className="metric-sparkline">
          <svg width="120" height="30" viewBox="0 0 120 30" aria-hidden="true">
            {cpuPath && (
              <>
                <path d={`${cpuPath} L 118 28 L 2 28 Z`} fill={cpuColor} fillOpacity="0.16" />
                <path
                  d={cpuPath}
                  stroke={cpuColor}
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </svg>
        </div>
        <div className={styles.metricBarTrack}>
          <div
            className={styles.metricBar}
            style={{ width: `${cpuPercent}%`, backgroundColor: cpuColor }}
          />
        </div>
        <p className={styles.metricDetail}>
          {fmtCpu(machine.cpuPercent)}% de {machine.cores} núcleos · Carga:{" "}
          {machine.load1.toFixed(2)}
          {totalServiceCpu > 0 && <span> · Servicios: {fmtCpu(totalServiceCpu)}%</span>}
        </p>
      </div>

      <div className={styles.metricCard} style={{ "--metric-color": ramColor } as CSSProperties}>
        <div className={styles.metricHeader}>
          <div className={styles.metricLabel}>
            <HardDrive size={14} strokeWidth={1.75} />
            <span>RAM</span>
          </div>
          <span className={styles.metricValue} style={{ color: ramColor }}>
            {fmtBytes(machine.memoryUsedBytes)} / {fmtBytes(machine.memoryTotalBytes)}
          </span>
        </div>
        <div className="metric-sparkline">
          <svg width="120" height="30" viewBox="0 0 120 30" aria-hidden="true">
            {ramPath && (
              <>
                <path d={`${ramPath} L 118 28 L 2 28 Z`} fill={ramColor} fillOpacity="0.16" />
                <path
                  d={ramPath}
                  stroke={ramColor}
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </svg>
        </div>
        <div className={styles.metricBarTrack}>
          <div
            className={styles.metricBar}
            style={{ width: `${ramPercent}%`, backgroundColor: ramColor }}
          />
        </div>
        <p className={styles.metricDetail}>
          {fmtBytes(machine.memoryUsedBytes)} de {fmtBytes(machine.memoryTotalBytes)} ({ramPercent}
          %)
          {totalServiceMem > 0 && <span> · Servicios: {fmtBytes(totalServiceMem)}</span>}
        </p>
      </div>

      <div className={styles.metricCard} style={{ "--metric-color": loadColor } as CSSProperties}>
        <div className={styles.metricHeader}>
          <div className={styles.metricLabel}>
            <Activity size={14} strokeWidth={1.75} />
            <span>Carga</span>
          </div>
          <span className={styles.metricValue} style={{ color: loadColor }}>
            {machine.load1.toFixed(2)}
          </span>
        </div>
        <div className="metric-sparkline">
          <svg width="120" height="30" viewBox="0 0 120 30" aria-hidden="true">
            {loadPath && (
              <>
                <path d={`${loadPath} L 118 28 L 2 28 Z`} fill={loadColor} fillOpacity="0.16" />
                <path
                  d={loadPath}
                  stroke={loadColor}
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </svg>
        </div>
        <div className={styles.metricBarTrack}>
          <div
            className={styles.metricBar}
            style={{ width: `${loadPercent}%`, backgroundColor: loadColor }}
          />
        </div>
        <p className={styles.metricDetail}>
          Load 1m: {machine.load1.toFixed(2)} de {machine.cores} ({loadPercent}%)
        </p>
      </div>
    </div>
  );
}
