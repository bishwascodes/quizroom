import type { ScoreboardPhase } from '../types/game'
import type { Room } from '../types/room'
import GameTopBar from './GameTopBar'
import Leaderboard from './Leaderboard'

interface ScoreboardScreenProps {
  room: Room
  nickname: string
  score: number
  phase: ScoreboardPhase
}

export default function ScoreboardScreen({ room, nickname, score, phase }: ScoreboardScreenProps) {
  const footer = phase.isLastQuestion
    ? 'That was the last question! Waiting for the host to show the final results...'
    : 'Waiting for the host to start the next question...'

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <GameTopBar
        variant="dark"
        title={room.title}
        questionNumber={phase.questionNumber}
        questionCount={room.questionCount}
        nickname={nickname}
        score={score}
      />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-6 sm:px-6">
        <p className="mb-3 text-center text-xs font-semibold tracking-widest text-violet-300 uppercase">
          Scoreboard after question {phase.questionNumber}
        </p>
        <Leaderboard entries={phase.leaderboard} footer={footer} />
      </main>
    </div>
  )
}
