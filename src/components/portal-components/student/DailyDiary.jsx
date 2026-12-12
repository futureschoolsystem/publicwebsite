"use client";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function DailyDiary() {
  const [diaries, setDiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const { data: session, status } = useSession();

  useEffect(() => {
    async function fetchDiaries() {
      if (status !== "authenticated") return;
      try {
        const res = await fetch(
          `/api/student/daily-diary/${session.user.registrationNo}`
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.diaries)) {
          setDiaries(data.diaries);
        }
      } catch (error) {
        console.error("Error fetching diaries:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchDiaries();
  }, [status, session]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4 text-gray-500">
        Loading diary entries...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Daily Diary</h2>
      {diaries.length === 0 ? (
        <p className="text-gray-500">No published diary entries found.</p>
      ) : (
        <div className="space-y-6">
          {diaries.map((diary) => (
            <div
              key={diary._id}
              className="border-2 border-[#1b365d] bg-white shadow-sm overflow-hidden"
            >
              <div className="text-center font-bold text-base py-2 border-b border-[#1b365d] text-[#1b365d]">
                FUTURE SCHOOL SYSTEM &mdash; DAILY DIARY
              </div>
              <div className="flex justify-between items-center px-3 py-1.5 text-sm font-bold border-b border-[#1b365d] text-[#1b365d]">
                <span>
                  Class: {diary.className}
                  {diary.section && diary.section !== "All" ? ` (${diary.section})` : ""}
                </span>
                <span>{diary.date}</span>
              </div>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#1b365d] text-white">
                    <th className="p-2 text-left w-[30%] border-r border-slate-500">SUBJECT</th>
                    <th className="p-2 text-left">HOME WORK</th>
                  </tr>
                </thead>
                <tbody>
                  {(diary.entries || []).map((entry, idx) => (
                    <tr key={idx} className="border-t border-[#1b365d]">
                      <td dir="auto" className="p-2 font-bold border-r border-[#1b365d]">
                        {entry.subject}
                      </td>
                      <td dir="auto" className="p-2">
                        {entry.homework}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
