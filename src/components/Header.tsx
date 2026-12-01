import { Gauge, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface HeaderProps {
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  isSlowerSpeed: boolean;
  onToggleSpeed: () => void;
  hasCollectedResponses: boolean;
  onClearSession: () => void;
}

export function Header({
  autoSpeak,
  onToggleAutoSpeak,
  isSlowerSpeed,
  onToggleSpeed,
  hasCollectedResponses,
  onClearSession,
}: HeaderProps) {
  return (
    <header className="glass-header sticky top-0 z-30">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 shrink-0">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-[#4F46E5]/90 via-[#3B82F6]/85 to-[#0891B2]/90 text-white shadow-[0_8px_20px_-6px_rgba(79,70,229,0.45),inset_0_1px_1px_rgba(255,255,255,0.65)]"
            aria-hidden="true"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-[#131A2E] whitespace-nowrap">
            VoiceMate
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSpeed}
            aria-pressed={isSlowerSpeed}
            className={`glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 whitespace-nowrap ${
              isSlowerSpeed
                ? 'border-[#4338CA]/35 bg-[#4338CA]/12 text-[#312E81]'
                : 'text-[#131A2E] hover:bg-white/85'
            }`}
          >
            <Gauge className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {isSlowerSpeed ? 'Slower Voice' : 'Normal Speed'}
            </span>
            <span className="sm:hidden">{isSlowerSpeed ? 'Slower' : 'Normal'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            aria-pressed={autoSpeak}
            className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-semibold text-[#131A2E] transition-all duration-200 hover:bg-white/85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 whitespace-nowrap"
          >
            {autoSpeak ? (
              <>
                <Volume2 className="h-4 w-4 text-[#0891B2]" aria-hidden="true" />
                <span>Voice On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-[#434E6B]" aria-hidden="true" />
                <span>Voice Muted</span>
              </>
            )}
          </button>

          {hasCollectedResponses && (
            <button
              type="button"
              onClick={onClearSession}
              className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-semibold text-[#131A2E] transition-all duration-200 hover:bg-white/85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 text-[#434E6B]" aria-hidden="true" />
              <span className="hidden sm:inline">Clear Session</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
