import { useState } from 'react';

import { hl } from '../highlight';
import { useCopy } from '../hooks';
import { IconCheck, IconCopy } from './icons';

/** One tab of the hero code panel: a file and its contents. */
export interface CodeTab {
  id: string;
  label: string;
  file: string;
  code: string;
}

export interface CodePanelProps {
  tabs: CodeTab[];
}

// Idle and active are separate sets: two utilities for one property on the same element are settled
// by stylesheet order, not by the order in `className`, so an override appended here would not win.
const CHIP_BASE =
  'font-mono text-xs border rounded-[7px] py-[5px] px-[11px] cursor-pointer transition-[color,border-color,background] duration-150';
const CHIP_IDLE = ' text-code-dim bg-transparent border-code-line hover:text-code-ink hover:border-code-hover';
const CHIP_ACTIVE = ' text-white bg-indigo border-[color-mix(in_oklab,var(--color-indigo),white_18%)]';

const COPY_BTN =
  'inline-flex items-center gap-1.5 bg-transparent border border-code-line text-code-dim py-[5px] px-2.5 rounded-[7px] text-xs cursor-pointer transition-[color,border-color] duration-150 hover:text-code-ink hover:border-code-hover';

const LINE = 'flex gap-4 whitespace-pre rounded-[5px] px-1.5 -mx-1.5';

export function CodePanel({ tabs }: CodePanelProps) {
  const [active, setActive] = useState(0);
  const [copied, copy] = useCopy();
  const { file, code } = tabs[active]!;
  const lines = code.trimEnd().split('\n');

  return (
    <div className="relative z-[1] bg-code-bg rounded-[14px] border border-code-edge shadow-[0_2px_4px_rgba(20,23,40,0.2),0_30px_60px_-28px_rgba(31,38,95,0.5)] overflow-hidden text-[13.5px]">
      {/* title bar */}
      <div className="flex items-center gap-3 px-3.5 py-3 border-b border-code-line bg-code-raised">
        <span className="inline-flex gap-[7px]">
          <i className="w-[11px] h-[11px] rounded-full block bg-[#e06c63]" />
          <i className="w-[11px] h-[11px] rounded-full block bg-[#e0b15a]" />
          <i className="w-[11px] h-[11px] rounded-full block bg-[#5cb877]" />
        </span>
        <span className="text-code-dim text-[12.5px] font-mono">{file}</span>
        <button className={`${COPY_BTN} font-mono ml-auto`} onClick={() => copy(code)}>
          {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
          {copied ? 'copied' : 'copy'}
        </button>
      </div>

      {/* tabs */}
      <div className="flex items-center gap-3.5 px-3.5 py-3 border-b border-code-line bg-code-sunk">
        <div className="flex gap-[7px] flex-wrap">
          {tabs.map((s, i) => (
            <button
              key={s.id}
              className={CHIP_BASE + (i === active ? CHIP_ACTIVE : CHIP_IDLE)}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* code body */}
      <pre className="m-0 px-4 pt-[18px] pb-5 overflow-x-auto leading-[1.62] font-mono">
        {lines.map((ln, i) => (
          <div key={i} className={LINE}>
            <span className="text-code-gutter select-none text-right w-[18px] flex-none">{i + 1}</span>
            <span className="text-code-ink">{ln ? hl(ln) : " "}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

/** Static (non-interactive) highlighted code block. */
export function CodeBlock({ code, file }: { code: string, file: string }) {
  const [copied, copy] = useCopy();
  const lines = code.split('\n');
  return (
    <div className="bg-code-bg rounded-[14px] border border-code-edge shadow-[0_2px_4px_rgba(20,23,40,0.2),0_30px_60px_-28px_rgba(31,38,95,0.5)] overflow-hidden text-[13.5px]">
      <div className="flex items-center gap-3 px-3.5 py-3 border-b border-code-line bg-code-raised">
        <span className="inline-flex gap-[7px]">
          <i className="w-[11px] h-[11px] rounded-full block bg-[#e06c63]" />
          <i className="w-[11px] h-[11px] rounded-full block bg-[#e0b15a]" />
          <i className="w-[11px] h-[11px] rounded-full block bg-[#5cb877]" />
        </span>
        <span className="text-code-dim text-[12.5px] font-mono">{file}</span>
        <button className={`${COPY_BTN} font-mono ml-auto`} onClick={() => copy(code)}>
          {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="m-0 px-4 pt-[18px] pb-5 overflow-x-auto leading-[1.62] font-mono">
        {lines.map((ln, i) => (
          <div key={i} className={LINE}>
            <span className="text-code-gutter select-none text-right w-[18px] flex-none">{i + 1}</span>
            <span className="text-code-ink">{ln ? hl(ln) : ' '}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}
