import Footer from '../components/Footer'
import Header from '../components/Header'
import Hero from '../components/Hero'
import QuizEntryBox from '../components/QuizEntryBox'
import StepCard from '../components/StepCard'
import { steps } from '../data/homeContent'

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-12">
        <Hero />

        <div className="mt-8">
          <QuizEntryBox />
        </div>

        <section id="how-it-works" aria-label="How it works" className="mt-12 sm:mt-14">
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map((step) => (
              <StepCard key={step.number} {...step} />
            ))}
          </ol>
        </section>
      </main>

      <Footer />
    </div>
  )
}
