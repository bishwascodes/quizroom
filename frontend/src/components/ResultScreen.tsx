import { answerShapes } from '../data/answerShapes'
import type { ResultPhase } from '../types/game'
import type { Room } from '../types/room'
import AnswerShapeTile from './AnswerShapeTile'
import GameTopBar from './GameTopBar'
import Leaderboard from './Leaderboard'
import RankValue from './RankValue'
import ResultCard from './ResultCard'

interface ResultScreenProps {
  room: Room
  nickname: string
  score: number
  phase: ResultPhase
}

export default function ResultScreen({ room, nickname, score, phase }: ResultScreenProps) {
  const { result, question } = phase
  const correctShape = answerShapes[result.correctIndex]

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

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-4 px-4 pb-6 sm:px-6 lg:grid-cols-2 lg:gap-6">
        <div className="flex flex-col gap-4">
          <ResultCard result={result} question={question} />

          {result.outcome === 'correct' ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/10 bg-night-card px-5 py-4">
                <p className="text-xs text-white/60">Your rank</p>
                <RankValue rank={result.rank} change={result.rankChange} />
              </div>
              <div className="rounded-2xl border border-white/10 bg-night-card px-5 py-4">
                <p className="text-xs text-white/60">Total score</p>
                <p className="font-display text-3xl font-bold">{result.totalScore.toLocaleString()}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-night-card px-5 py-4">
              <AnswerShapeTile
                shape={correctShape.shape}
                colorClass={correctShape.colorClass}
                className="size-12 rounded-xl"
                iconClassName="size-5"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/60">Correct answer</p>
                <p className="truncate font-display text-xl font-bold">
                  {question.options[result.correctIndex]}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-white/60">Your rank</p>
                <RankValue rank={result.rank} change={result.rankChange} />
              </div>
            </div>
          )}
        </div>

        <Leaderboard entries={result.leaderboard} footer={footer} />
      </main>
    </div>
  )
}
