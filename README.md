<p align="center"><a href="https://skypank-coder.github.io/slipthrough/"><img src="docs/story.png" alt="Maya got 5 out of 5. Does she understand decimals? Five decimal questions, all ticked." width="100%"></a></p>

<h1 align="center">Slipthrough</h1>

<p align="center"><b>Find the wrong ideas that slip through your quiz.</b></p>

<p align="center"><a href="https://skypank-coder.github.io/slipthrough/"><b>Open the tool</b></a> &nbsp;·&nbsp; <a href="https://youtu.be/77Evu_4u4ok"><b>Watch the demo</b></a> &nbsp;·&nbsp; <a href="#how-it-was-tested"><b>See the test results</b></a></p>

Maya gets every question right. She also believes that longer decimals are bigger. Her quiz only had questions where that wrong rule gives the right answer, so nobody finds out.

Slipthrough is for teachers. You paste a quiz. It sends 29 known wrong ideas through your questions, marks each one like a normal student, and shows which ones slip through with full marks. Then it swaps the few questions that let them pass.

## Try it in one minute

1. Open [the tool](https://skypank-coder.github.io/slipthrough/) and decide if Maya understands decimals.
2. Choose **Order of operations**. It is a real practice set from an open textbook. Two wrong ideas get everything right.
3. Choose **Fix this quiz** and watch them get caught.

There is no account and no key. It runs in the browser, and nothing you type is sent anywhere.

| Before: two wrong ideas pass | After: none do |
|---|---|
| ![Two of five wrong ideas slip through the quiz](docs/before.png) | ![After swapping four questions, no wrong idea slips through](docs/after.png) |

## The problem

A right answer does not show how a student got there.

- In 1973 S. H. Erlwanger wrote about [Benny](https://gwern.net/doc/math/1973-erlwanger.pdf), a twelve year old who was one of his teacher's best pupils. He passed tests set at 80% using his own wrong rules for fractions and decimals.
- In 2024, over 25% of the students in a remedial maths course at UC San Diego had a 4.0 average in high school maths, according to [the university's own report](https://senate.ucsd.edu/media/740347/sawg-report-on-admissions-review-docs.pdf).
- Steinle and Stacey tested thousands of Australian students on decimals. They found misunderstandings "[masked by ability to perform correctly in most circumstances](https://merga.net.au/wp-content/uploads/DOCS/common/Uploaded%20files/Annual%20Conference%20Proceedings/2004%20Annual%20Conference%20Proceedings/RP652004%20Steinle%20Stacey.pdf)".

Teachers are told to write better questions. They rarely get a way to test the questions.

## What it does

| Part | What happens |
|---|---|
| **Check a quiz** | Every wrong idea hops through your questions. A square with a tick means the idea gave the right answer. A cross means it was caught. |
| **Fix a quiz** | Swaps one question at a time until no idea on the list reaches your pass mark. You see every change and can go back. |
| **Print** | A clean quiz, and an answer key that says what each wrong answer may mean. |
| **Check a student** | Enter one student's answers. The tool lists every idea that would write the same answers, then gives you the one question that tells them apart. |

It covers comparing decimals, comparing fractions, adding and subtracting fractions, whole number subtraction, negative numbers, order of operations and percentages.

## How it works

Each wrong idea is a small function that answers a question the way a student holding that idea would. "Longer is bigger" reads the digits after the point as a whole number. "Borrow, but never pay back" does column subtraction and forgets to lower the next digit.

The checker compares those answers with the right ones. An idea counts only if at least one question could show it, so a quiz without powers is never blamed for missing "a power means times". Those ideas are listed as not tested.

The fixer builds a pool of ordinary questions of about the same size, and picks the swap that takes the most marks away from the wrong ideas. It also keeps the right answer from always being the first choice.

There is no AI model in the tool. The same quiz always gives the same result, and you can read every rule in [`src/engine/rules.ts`](src/engine/rules.ts).

## How it was tested

**On a real textbook.** I ran every exercise set the tool can read in *Fundamentals of Mathematics* by Burzynski and Ellis: 33 sets, 304 questions. At a pass mark of 80%, 5 sets would pass a student who follows a wrong rule, and 3 of those would give full marks. The fixer closed all 5.

The one that surprised me is in the order of operations lesson. In Practice Set C a subtraction never comes before an addition, and a division never comes before a multiplication. A student who reads PEMDAS letter by letter gets every question right. The longer exercise list after it does catch them.

**On simulated students.** 2,000 of each kind, on the six example quizzes. Every student makes a random slip on 5% of questions.

| Students who score 80% or more | Old quiz | Fixed quiz |
|---|---|---|
| Understand it | 95% | 95% |
| Follow a wrong idea that slipped through | 92% | 8% |

**On itself.** 73 automatic tests check each rule against a worked example, many of them taken from the studies. One of them types 4,000 random and broken quizzes to make sure nothing crashes.

Run it yourself:

```
npm install
npm test
npm run audit:book
npm run simulate
npm run dev
```

## What it cannot do yet

- It has not been used in a classroom. Real students mix ideas, change their minds and guess.
- It knows 29 ideas. A quiz that passes the check can still miss an idea that is not on the list.
- It reads typed number questions. It does not read word problems, diagrams or photos.
- A swapped question can be a little harder than the old one. The teacher decides.

## What comes next

A small classroom trial. Two teachers, one topic, half the class on the old quiz and half on the fixed one, then a two minute talk with each student about how they worked it out. The question is whether the fixed quiz agrees with the talk more often.

## Work this builds on

Running wrong rules as code goes back to the BUGGY program by Brown and Burton in 1978. [MalruleLib](https://arxiv.org/abs/2601.03217) does it at large scale to test language models, and [conceptual mutation testing](https://programming-journal.org/2024/8/7/) uses the idea for programming exercises. After building this I found another entry in the same hackathon that also runs wrong rules as code, to work out what one pupil believes. Slipthrough starts from the other end: it tests the teacher's quiz and repairs it. The studies behind each wrong idea are listed [in the tool](https://skypank-coder.github.io/slipthrough/#/ideas). Ten of the 29 are common classroom slips without a study, and they are labelled that way.

I used Claude, an AI coding assistant, to help write and test the code and to make the video. The voice in the video is computer generated.

Code is under the [MIT licence](LICENSE). Other people's work is listed in [NOTICES.md](NOTICES.md).
