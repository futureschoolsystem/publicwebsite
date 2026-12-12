"use client";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function Syllabus() {
  const [syllabuses, setSyllabuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTerm, setSelectedTerm] = useState("All");
  const { data: session, status } = useSession();

  useEffect(() => {
    async function fetchSyllabus() {
      if (status !== "authenticated") return;
      try {
        const res = await fetch(
          `/api/student/syllabus/${session.user.registrationNo}`
        );
        const data = await res.json();
        const list = data.syllabuses || data.Syllabus || [];
        if (data.success && Array.isArray(list)) {
          setSyllabuses(list);
        }
      } catch (err) {
        console.error("Error fetching syllabus:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchSyllabus();
  }, [status, session]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4 text-gray-500">
        Loading syllabus...
      </div>
    );
  }

  const filtered =
    selectedTerm === "All"
      ? syllabuses
      : syllabuses.filter((s) => s.term === selectedTerm);

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-bold text-slate-900">Class Syllabus</h2>
        <select
          value={selectedTerm}
          onChange={(e) => setSelectedTerm(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="All">All Terms &amp; Assessments</option>
          <option value="First Term">1st Term</option>
          <option value="Second Term">2nd Term</option>
          <option value="First Assessment">1st Assessment</option>
          <option value="Second Assessment">2nd Assessment</option>
          <option value="Third Assessment">3rd Assessment</option>
          <option value="Fourth Assessment">4th Assessment</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-500">No published syllabus found.</p>
      ) : (
        <div className="space-y-6">
          {filtered.map((item) => (
            <div
              key={item._id}
              className="border border-slate-400 bg-white shadow-sm p-4 space-y-3"
            >
              <div className="text-center">
                <h3 className="text-lg font-bold underline uppercase">
                  SYLLABUS {item.term} {item.academicYear}
                </h3>
                <p className="text-base font-bold underline mt-1">
                  Class: {item.className}
                </p>
              </div>
              <table className="w-full border-collapse text-sm border border-slate-500">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="p-2 border border-slate-500 text-center w-[24%]">Subjects</th>
                    <th className="p-2 border border-slate-500 text-center">Syllabus</th>
                  </tr>
                </thead>
                <tbody>
                  {(item.entries || []).map((entry, idx) => {
                    const lines = String(entry.content || "")
                      .split(/\r?\n/)
                      .map((l) => l.trim())
                      .filter(Boolean);
                    return (
                      <tr key={idx}>
                        <td
                          dir="auto"
                          className="p-2 font-bold text-center border border-slate-500 align-middle"
                        >
                          {entry.subject}
                        </td>
                        <td className="p-2 border border-slate-500 align-top">
                          {lines.map((line, lIdx) => (
                            <div key={lIdx} dir="auto" className="py-0.5">
                              &rsaquo; {line}
                            </div>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
