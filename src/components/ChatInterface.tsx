"use client";

import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

type ChatMessage = {
  content: string;
  role: "assistant" | "user";
  structured?: StructuredResponse;
};

type ChatInterfaceProps = {
  userId?: string;
};

type Match = {
  amount_or_stipend: string;
  deadline_or_duration: string;
  link: string;
  title: string;
  type: string;
  why_matched: string;
};

type RoadmapStep = {
  resource: string;
  step: string;
  task: string;
};

type MatchesResponse = {
  kind: "matches";
  matches: Match[];
};

type RoadmapResponse = {
  kind: "roadmap";
  missingSkills: string[];
  roadmap: RoadmapStep[];
};

type StructuredResponse = MatchesResponse | RoadmapResponse;

const fallbackMessage =
  "I couldn't reach the opportunity matching service. Please try again in a moment.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMatch(value: unknown): value is Match {
  if (!isRecord(value)) {
    return false;
  }

  return [
    "title",
    "type",
    "why_matched",
    "amount_or_stipend",
    "deadline_or_duration",
    "link",
  ].every((key) => typeof value[key] === "string");
}

function isRoadmapStep(value: unknown): value is RoadmapStep {
  return (
    isRecord(value) &&
    typeof value.step === "string" &&
    typeof value.task === "string" &&
    typeof value.resource === "string"
  );
}

function parseStructuredResponse(content: string): StructuredResponse | undefined {
  const json = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    const parsed: unknown = JSON.parse(json);
    if (!isRecord(parsed)) {
      return undefined;
    }

    if (Array.isArray(parsed.matches) && parsed.matches.every(isMatch)) {
      return { kind: "matches", matches: parsed.matches };
    }

    if (
      Array.isArray(parsed.missing_skills) &&
      parsed.missing_skills.every((skill) => typeof skill === "string") &&
      Array.isArray(parsed.roadmap) &&
      parsed.roadmap.every(isRoadmapStep)
    ) {
      return {
        kind: "roadmap",
        missingSkills: parsed.missing_skills,
        roadmap: parsed.roadmap,
      };
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function MatchCard({ match }: { match: Match }) {
  const isInternship = match.type.toLowerCase().includes("intern");
  const badgeClasses = isInternship
    ? "bg-emerald-100 text-emerald-700"
    : "bg-blue-100 text-blue-700";

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">{match.title}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClasses}`}>
          {match.type}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{match.why_matched}</p>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium text-slate-900">Amount or stipend</dt>
          <dd className="mt-1 text-slate-600">{match.amount_or_stipend}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-900">Deadline or duration</dt>
          <dd className="mt-1 text-slate-600">{match.deadline_or_duration}</dd>
        </div>
      </dl>
      {match.link !== "Not specified" && match.link ? (
        <a
          className="mt-4 inline-flex text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline"
          href={match.link}
          rel="noreferrer"
          target="_blank"
        >
          View opportunity
        </a>
      ) : null}
    </article>
  );
}

function RoadmapCard({ roadmap }: { roadmap: RoadmapResponse }) {
  return (
    <article className="w-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-semibold text-slate-900">Skill-gap roadmap</h3>
      <div className="mt-4">
        <p className="text-sm font-medium text-slate-700">Missing skills</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {roadmap.missingSkills.length > 0 ? (
            roadmap.missingSkills.map((skill) => (
              <span
                className="rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700"
                key={skill}
              >
                {skill}
              </span>
            ))
          ) : (
            <span className="text-sm text-slate-600">No clear skill gaps identified.</span>
          )}
        </div>
      </div>
      <ol className="mt-5 space-y-4">
        {roadmap.roadmap.map((item, index) => (
          <li className="flex gap-3" key={`${item.step}-${index}`}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
              {index + 1}
            </span>
            <div>
              <p className="font-medium text-slate-900">{item.step}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">{item.task}</p>
              <p className="mt-1 text-sm text-blue-700">Resource: {item.resource}</p>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function ChatInterface({ userId = "student" }: ChatInterfaceProps) {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string>();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [isLoading, messages]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();
    if (!message || isLoading) {
      return;
    }

    setMessages((currentMessages) => [
      ...currentMessages,
      { content: message, role: "user" },
    ]);
    setInput("");
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) {
        throw new Error("NEXT_PUBLIC_API_URL is not configured.");
      }

      const apiBaseUrl = apiUrl.replace(/\/+$/, "");
      const response = await fetch(`${apiBaseUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          user_id: userId,
          ...(sessionId ? { session_id: sessionId } : {}),
        }),
      });

      if (!response.ok) {
        throw new Error(`Chat request failed with status ${response.status}.`);
      }

      const data: { response?: string; session_id?: string } = await response.json();
      const assistantResponse = data.response;
      if (!assistantResponse) {
        throw new Error("Chat response did not include a message.");
      }

      if (data.session_id) {
        setSessionId(data.session_id);
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          content: assistantResponse,
          role: "assistant",
          structured: parseStructuredResponse(assistantResponse),
        },
      ]);
    } catch {
      setMessages((currentMessages) => [
        ...currentMessages,
        { content: fallbackMessage, role: "assistant" },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      setInput((await file.text()).slice(0, 2000));
    } catch {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          content: "I couldn't read that text file. Please try another .txt file.",
          role: "assistant",
        },
      ]);
    } finally {
      event.target.value = "";
    }
  }

  function requestRoadmap(title: string) {
    setInput(
      `Create a skill-gap roadmap for the top match: ${title}. Identify missing skills and give a step-by-step preparation plan.`,
    );
    inputRef.current?.focus();
  }

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-6 py-4">
        <h2 className="text-lg font-semibold text-slate-900">Opportunity chat</h2>
        <p className="mt-1 text-sm text-slate-600">
          Share your student profile to receive matched opportunities.
        </p>
      </div>

      <div className="h-96 space-y-4 overflow-y-auto bg-slate-50 p-6">
        {messages.length === 0 && !isLoading ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">
            Tell us about your course, skills, interests, location, and career goals.
          </p>
        ) : null}

        {messages.map((message, index) => {
          const messageKey = `${message.role}-${index}`;

          if (message.role === "user") {
            return (
              <div className="flex justify-end" key={messageKey}>
                <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-blue-600 px-4 py-3 text-sm leading-6 text-white">
                  {message.content}
                </p>
              </div>
            );
          }

          if (message.structured?.kind === "matches") {
            const topMatch = message.structured.matches[0];
            return (
              <div className="w-full space-y-3" key={messageKey}>
                {message.structured.matches.length > 0 ? (
                  message.structured.matches.map((match) => (
                    <MatchCard key={`${match.type}-${match.title}`} match={match} />
                  ))
                ) : (
                  <p className="rounded-2xl rounded-bl-sm bg-slate-200 px-4 py-3 text-sm text-slate-800">
                    No matching opportunities were found yet.
                  </p>
                )}
                {topMatch ? (
                  <button
                    className="rounded-lg border border-blue-600 bg-white px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
                    onClick={() => requestRoadmap(topMatch.title)}
                    type="button"
                  >
                    Get skill-gap roadmap for top match
                  </button>
                ) : null}
              </div>
            );
          }

          if (message.structured?.kind === "roadmap") {
            return <RoadmapCard key={messageKey} roadmap={message.structured} />;
          }

          return (
            <div className="flex justify-start" key={messageKey}>
              <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-slate-200 px-4 py-3 text-sm leading-6 text-slate-800">
                {message.content}
              </p>
            </div>
          );
        })}

        {isLoading ? (
          <div className="flex justify-start">
            <p className="rounded-2xl rounded-bl-sm bg-slate-200 px-4 py-3 text-sm text-slate-700">
              Thinking...
            </p>
          </div>
        ) : null}
        <div ref={messagesEndRef} />
      </div>

      <form className="space-y-3 p-6" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700" htmlFor="profile-file">
          Upload a student profile (.txt)
        </label>
        <input
          accept=".txt,text/plain"
          className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 text-sm text-slate-700 file:mr-4 file:cursor-pointer file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100"
          id="profile-file"
          onChange={handleFileChange}
          type="file"
        />
        <label className="sr-only" htmlFor="chat-message">
          Student profile message
        </label>
        <textarea
          className="min-h-28 w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          disabled={isLoading}
          id="chat-message"
          onChange={(event) => setInput(event.target.value)}
          placeholder="Example: I am a second-year computer science student in Pune interested in AI internships and scholarships."
          ref={inputRef}
          value={input}
        />
        <div className="flex justify-end">
          <button
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
            disabled={!input.trim() || isLoading}
            type="submit"
          >
            {isLoading ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default ChatInterface;
