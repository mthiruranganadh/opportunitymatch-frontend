"use client";

import { useAuth, useUser } from "@clerk/nextjs";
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

type Match = {
  amount_or_stipend: string;
  deadline_or_duration: string;
  link: string;
  title: string;
  type: string;
  why_matched: string;
  eligibility_status?: "CONFIRMED" | "POSSIBLE" | "UNKNOWN";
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

type StudentProfileData = {
  full_name?: string;
  education_level?: string;
  field_of_study?: string;
  institution?: string;
  degree?: string;
  skills?: string[];
  interests?: string[];
  state?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function determineEligibility(whyMatched: string): "CONFIRMED" | "POSSIBLE" | "UNKNOWN" {
  const upper = whyMatched.toUpperCase();
  if (upper.includes("CONFIRMED")) return "CONFIRMED";
  if (upper.includes("POSSIBLE") || upper.includes("POTENTIAL")) return "POSSIBLE";
  return "UNKNOWN";
}

function isMatch(value: unknown): value is Match {
  if (!isRecord(value)) return false;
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
    if (!isRecord(parsed)) return undefined;

    if (Array.isArray(parsed.matches) && parsed.matches.every(isMatch)) {
      const enrichedMatches: Match[] = parsed.matches.map((m) => ({
        ...m,
        eligibility_status: determineEligibility(m.why_matched),
      }));
      return { kind: "matches", matches: enrichedMatches };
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

function MatchCard({
  match,
  onRequestRoadmap,
}: {
  match: Match;
  onRequestRoadmap: (title: string) => void;
}) {
  const isInternship = match.type.toLowerCase().includes("intern");
  const typeBadgeClasses = isInternship
    ? "bg-purple-100 text-purple-700 border-purple-200"
    : "bg-blue-100 text-blue-700 border-blue-200";

  const eligibilityStatus = match.eligibility_status ?? determineEligibility(match.why_matched);

  const eligibilityBadges = {
    CONFIRMED: {
      label: "Confirmed Eligible",
      classes: "bg-emerald-100 text-emerald-800 border-emerald-300",
      dot: "bg-emerald-500",
    },
    POSSIBLE: {
      label: "Possible Fit (Verify Criteria)",
      classes: "bg-amber-100 text-amber-800 border-amber-300",
      dot: "bg-amber-500",
    },
    UNKNOWN: {
      label: "Eligibility Info Needed",
      classes: "bg-slate-100 text-slate-700 border-slate-300",
      dot: "bg-slate-400",
    },
  }[eligibilityStatus];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900">{match.title}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeBadgeClasses}`}
            >
              {match.type}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${eligibilityBadges.classes}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${eligibilityBadges.dot}`} />
              {eligibilityBadges.label}
            </span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-600">{match.why_matched}</p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 rounded-lg bg-slate-50 p-3">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Award / Stipend
          </dt>
          <dd className="mt-1 font-semibold text-slate-800">{match.amount_or_stipend}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Deadline / Duration
          </dt>
          <dd className="mt-1 font-semibold text-slate-800">{match.deadline_or_duration}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        {match.link && match.link !== "Not specified" ? (
          <a
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            href={match.link}
            rel="noreferrer"
            target="_blank"
          >
            Official Application Portal ↗
          </a>
        ) : (
          <span className="text-xs text-slate-400">Portal link: Contact institution</span>
        )}

        <button
          className="rounded-lg border border-blue-600 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
          onClick={() => onRequestRoadmap(match.title)}
          type="button"
        >
          Generate Learning Roadmap →
        </button>
      </div>
    </article>
  );
}

function RoadmapCard({ roadmap }: { roadmap: RoadmapResponse }) {
  return (
    <article className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Personalized Skill-Gap Roadmap</h3>
          <p className="text-xs text-slate-500">Actionable preparation plan tailored to your profile</p>
        </div>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">
          Targeted Preparation
        </span>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Identified Skill Gaps
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {roadmap.missingSkills.length > 0 ? (
            roadmap.missingSkills.map((skill) => (
              <span
                className="inline-flex items-center rounded-md bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700 ring-1 ring-inset ring-orange-200"
                key={skill}
              >
                + {skill}
              </span>
            ))
          ) : (
            <span className="text-sm text-emerald-700">✓ No critical missing skills detected.</span>
          )}
        </div>
      </div>

      <ol className="mt-6 space-y-4">
        {roadmap.roadmap.map((item, index) => (
          <li className="flex gap-4 rounded-lg border border-slate-100 bg-slate-50 p-4" key={`${item.step}-${index}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-sm">
              {index + 1}
            </span>
            <div className="space-y-1">
              <p className="font-semibold text-slate-900">{item.step}</p>
              <p className="text-sm leading-6 text-slate-600">{item.task}</p>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                <span className="font-semibold text-blue-600">Resource:</span>
                <span>{item.resource}</span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function ChatInterface() {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string>();
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load stored profile from backend when authenticated
  useEffect(() => {
    async function loadProfile() {
      if (!isSignedIn) return;
      try {
        const token = await getToken();
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        if (!apiUrl || !token) return;

        const res = await fetch(`${apiUrl.replace(/\/+$/, "")}/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.profile) setProfile(data.profile);
        }
      } catch {
        // Non-blocking profile load
      }
    }
    loadProfile();
  }, [isSignedIn, getToken]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [isLoading, messages]);

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    try {
      const token = await getToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl || !token) return;

      const res = await fetch(`${apiUrl.replace(/\/+$/, "")}/profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        setIsEditingProfile(false);
      }
    } catch {
      // Non-blocking save
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();
    if (!message || isLoading) return;

    setErrorMessage(null);
    setMessages((current) => [...current, { content: message, role: "user" }]);
    setInput("");
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) {
        throw new Error("NEXT_PUBLIC_API_URL is not configured.");
      }

<<<<<<< HEAD
      // Obtain verified Clerk token
      const token = await getToken();
      const apiBaseUrl = apiUrl.replace(/\/+$/, "");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

=======
      const apiBaseUrl = apiUrl.replace(/\/+$/, "");
>>>>>>> b69b937495750ec66a745f01200f28addfce1869
      const response = await fetch(`${apiBaseUrl}/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message,
          profile: profile || {},
          ...(sessionId ? { session_id: sessionId } : {}),
        }),
      });

      if (response.status === 401) {
        throw new Error("Your session has expired. Please sign in again to continue.");
      }

      if (!response.ok) {
        throw new Error(`Opportunity service returned error (HTTP ${response.status}). Please try again.`);
      }

      const data: { response?: string; session_id?: string } = await response.json();
      const assistantResponse = data.response;
      if (!assistantResponse) {
        throw new Error("AI did not return a response payload.");
      }

      if (data.session_id) {
        setSessionId(data.session_id);
      }

      setMessages((current) => [
        ...current,
        {
          content: assistantResponse,
          role: "assistant",
          structured: parseStructuredResponse(assistantResponse),
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to connect to the matching service.";
      setErrorMessage(msg);
      setMessages((current) => [
        ...current,
        {
          content: `Unable to complete request: ${msg}`,
          role: "assistant",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      setInput(text.slice(0, 2000));
    } catch {
      setErrorMessage("Could not parse file. Please upload a standard .txt file.");
    } finally {
      event.target.value = "";
    }
  }

  function requestRoadmap(title: string) {
    setInput(
      `Create a detailed skill-gap roadmap for: ${title}. Analyze required skills, contrast them with my profile, and provide a step-by-step preparation plan.`
    );
    inputRef.current?.focus();
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Student Profile Quick View Card */}
      {isSignedIn ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Verified Student Profile
              </h2>
              <p className="text-xs text-slate-500">
                Profile details used for accurate opportunity matching
              </p>
            </div>
            <button
              className="text-xs font-semibold text-blue-600 hover:underline"
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              type="button"
            >
              {isEditingProfile ? "Done" : "Edit Profile"}
            </button>
          </div>

          {isEditingProfile ? (
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={handleProfileSave}>
              <div>
                <label className="text-xs font-medium text-slate-600">Full Name</label>
                <input
                  className="mt-1 w-full rounded border border-slate-300 p-2 text-sm"
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  type="text"
                  value={profile?.full_name ?? user?.fullName ?? ""}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Education Level & Degree</label>
                <input
                  className="mt-1 w-full rounded border border-slate-300 p-2 text-sm"
                  onChange={(e) => setProfile({ ...profile, education_level: e.target.value })}
                  placeholder="e.g. B.Tech Computer Science"
                  type="text"
                  value={profile?.education_level ?? ""}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Field of Study</label>
                <input
                  className="mt-1 w-full rounded border border-slate-300 p-2 text-sm"
                  onChange={(e) => setProfile({ ...profile, field_of_study: e.target.value })}
                  placeholder="e.g. AI / Machine Learning"
                  type="text"
                  value={profile?.field_of_study ?? ""}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Location / State</label>
                <input
                  className="mt-1 w-full rounded border border-slate-300 p-2 text-sm"
                  onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                  placeholder="e.g. Maharashtra"
                  type="text"
                  value={profile?.state ?? ""}
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  className="rounded bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  type="submit"
                >
                  Save Profile
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">Student: </span>
                {profile?.full_name ?? user?.fullName ?? "Indian College Student"}
              </div>
              <div>
                <span className="font-semibold text-slate-800">Degree: </span>
                {profile?.education_level || "Not specified (Provide in chat)"}
              </div>
              <div>
                <span className="font-semibold text-slate-800">Field: </span>
                {profile?.field_of_study || "Engineering & Technology"}
              </div>
            </div>
          )}
        </section>
      ) : null}

      {/* Main Chat Interface */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="border-b border-slate-200 bg-slate-50/50 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">AI Opportunity Discovery Chat</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Tell OpportunityMatch AI about your academic background to find verified scholarships and internships.
          </p>
        </header>

        {/* Message Log */}
        <div className="h-[440px] space-y-4 overflow-y-auto bg-slate-50/40 p-6">
          {messages.length === 0 && !isLoading ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <h3 className="text-sm font-semibold text-slate-800">
                Ready to discover scholarships & internships?
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                Share your degree, graduation year, key skills, and goals. You can also upload your resume or profile as a .txt file.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 transition"
                  onClick={() =>
                    setInput(
                      "I am a 2nd-year B.Tech Computer Science student in Pune with Python and Machine Learning skills. What scholarships and internships fit me?"
                    )
                  }
                  type="button"
                >
                  💡 Sample 2nd Year CS Student Query
                </button>
              </div>
            </div>
          ) : null}

          {messages.map((message, index) => {
            const messageKey = `${message.role}-${index}`;

            if (message.role === "user") {
              return (
                <div className="flex justify-end" key={messageKey}>
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-blue-600 px-4 py-3 text-sm leading-6 text-white shadow-sm">
                    {message.content}
                  </p>
                </div>
              );
            }

            if (message.structured?.kind === "matches") {
              return (
                <div className="w-full space-y-3" key={messageKey}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Matched Opportunities ({message.structured.matches.length})
                    </p>
                  </div>
                  {message.structured.matches.length > 0 ? (
                    message.structured.matches.map((match) => (
                      <MatchCard
                        key={`${match.type}-${match.title}`}
                        match={match}
                        onRequestRoadmap={requestRoadmap}
                      />
                    ))
                  ) : (
                    <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700">
                      No matching opportunities currently fit these criteria. Try expanding your search or updating skills.
                    </p>
                  )}
                </div>
              );
            }

            if (message.structured?.kind === "roadmap") {
              return <RoadmapCard key={messageKey} roadmap={message.structured} />;
            }

            return (
              <div className="flex justify-start" key={messageKey}>
                <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-white border border-slate-200 p-4 text-sm leading-6 text-slate-800 shadow-sm">
                  {message.content}
                </div>
              </div>
            );
          })}

          {/* Loading Skeleton */}
          {isLoading ? (
            <div className="flex justify-start">
              <div className="w-72 space-y-2 rounded-2xl rounded-bl-sm bg-white border border-slate-200 p-4 shadow-sm animate-pulse">
                <div className="h-3 w-1/2 rounded bg-slate-200" />
                <div className="h-2.5 w-full rounded bg-slate-100" />
                <div className="h-2.5 w-4/5 rounded bg-slate-100" />
                <p className="pt-2 text-xs font-semibold text-blue-600">
                  OpportunityMatch AI is evaluating opportunities...
                </p>
              </div>
            </div>
          ) : null}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form className="border-t border-slate-200 bg-white p-4 space-y-3" onSubmit={handleSubmit}>
          {errorMessage ? (
            <div className="flex items-center justify-between rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200">
              <span>{errorMessage}</span>
              <button
                className="font-bold underline"
                onClick={() => setErrorMessage(null)}
                type="button"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <label
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition"
              htmlFor="profile-file-upload"
            >
              📄 Upload Profile (.txt)
              <input
                accept=".txt,text/plain"
                className="sr-only"
                id="profile-file-upload"
                onChange={handleFileChange}
                type="file"
              />
            </label>
            <span className="text-[11px] text-slate-400">
              Matches grounded in verified Indian opportunities
            </span>
          </div>

          <div className="relative">
            <textarea
              className="min-h-24 w-full resize-y rounded-xl border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
              disabled={isLoading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Example: I'm a 3rd year electronics student in Bengaluru looking for internships in embedded systems and government scholarships."
              ref={inputRef}
              value={input}
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              disabled={!input.trim() || isLoading}
              type="submit"
            >
              {isLoading ? "Analyzing..." : "Find Opportunities"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ChatInterface;
