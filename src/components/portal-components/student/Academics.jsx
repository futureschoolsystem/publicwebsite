import React from 'react'
import { useSession } from 'next-auth/react'
import axios from 'axios';

const Academics = () => {
  const { data: session } = useSession();
  const currentYear = new Date().getFullYear().toString();
  const [year, setYear] = React.useState(currentYear);
  const [testType, setTestType] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [awards, setAwards] = React.useState([]);
  const [awardsLoading, setAwardsLoading] = React.useState(false);

  React.useEffect(() => {
    async function loadAwards() {
      if (!session?.user?.registrationNo) return;
      try {
        setAwardsLoading(true);
        const res = await axios.get(`/api/student/awards/${session.user.registrationNo}`);
        if (res.data?.success && Array.isArray(res.data.awards)) {
          setAwards(res.data.awards);
        }
      } catch (err) {
        console.error('Error loading student awards:', err);
      } finally {
        setAwardsLoading(false);
      }
    }
    loadAwards();
  }, [session?.user?.registrationNo]);

  const currentYearNum = new Date().getFullYear();
  const availableYears = [
    currentYearNum.toString(),
    (currentYearNum - 1).toString(),
    (currentYearNum - 2).toString(),
    (currentYearNum - 3).toString(),
  ];

  const handleFetchResult = async (targetYear = year, targetTestType = testType) => {
    if (!session?.user?.registrationNo) return;
    if (!targetTestType) {
      alert('Please select a test type / term.');
      return;
    }
    try {
      setLoading(true);
      const response = await axios.get('/api/student/academics', {
        params: {
          registrationNo: session.user.registrationNo,
          testType: targetTestType,
          year: targetYear,
        },
      });

      if (response.data.success === false) {
        alert(response.data.message);
        return;
      }

      if (targetTestType === 'Second Term') {
        printResultCardsForSecondTerm(response.data.result);
      } else {
        printResultCards(response.data.result);
      }
    } catch (error) {
      console.error('Error fetching academic records:', error);
      const msg = error?.response?.data?.message || 'Failed to load academic records.';
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

function printResultCardsForSecondTerm(data) {
  const printWindow = window.open("", "", "width=1000,height=700");

  let htmlContent = `
  <!DOCTYPE html>
  <html>
    <head>
      <title>Student Result Cards</title>
      <!-- Tailwind CSS CDN -->
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        @media print {
          .page-break {
            page-break-after: always;
          }
        }

        .watermark {
          position: relative;
        }

        .watermark-img {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 300px;
          opacity: 0.1;
          transform: translate(-50%, -50%);
          z-index: 0;
        }

        .watermark .content {
          position: relative;
          z-index: 1; /* text stays on top */
        }
      </style>
    </head>
    <body class="font-sans p-[2px] bg-white">
  `;

  for (const studentResult of data) {
    const testResults = Array.isArray(studentResult.record?.testResults)
      ? studentResult.record.testResults
      : [];

    const firstTermTestResults = Array.isArray(studentResult.firstTermRecord?.testResults)
      ? studentResult.firstTermRecord.testResults
      : [];
    
    let firstTermTotalMarks=0;
    let firstTermObtainedMarks=0;
    let secondTermTotalMarks=0;
    let secondTermObtainedMarks=0;
    let deviderForTotalPercentage=1;
    if(firstTermTestResults.length > 0 && testResults.length > 0){
      deviderForTotalPercentage=2;
    }
let percentage1=0;
let percentage2=0;
    htmlContent += `
      <div class="page-break watermark">
        <img src="logo.png" class="watermark-img"/>
        <div class="min-h-[94vh] border border-black">
          <div class="p-2">
            <!-- Header -->
            <div class="flex justify-between items-center mb-0">
              <img src="/futureschoollogo.png" alt="logo" class="w-25 h-20" />
              <img src="${studentResult?.student?.photo || "/profile.jpg"}" alt="student-pic" class="w-25 h-20 object-cover rounded border" />
            </div>
 
            <div class="text-center mb-1">
              <p class="text-2xl font-serif font-bold">RESULT CARD</p>
            </div>

            <div class="text-center text-lg font-serif font-semibold mb-1">
              ${studentResult?.record?.testType?.toUpperCase() || ""} (Annual)
              ${studentResult?.record?.year - 1} -
              ${Number(studentResult?.record?.year)}
            </div>

            <!-- Student Info -->
            <table class="w-full border border-black text-sm mb-2">
              <tr class="border">
                <td class="border border-black px-2 py-1"><b>Admission ID</b>: ${studentResult?.student?.registrationNo || ""}</td>
                <td class="border border-black px-2 py-1"><b>Campus</b>: ${studentResult?.student?.campusName || ""}</td>
              </tr>
              <tr>
                <td class="border border-black px-2 py-1"><b>Student's Name</b>: ${studentResult?.student?.name || ""}</td>
                <td class="border border-black px-2 py-1"><b>Father's Name</b>: ${studentResult?.student?.fatherName || ""}</td>
              </tr>
              <tr>
                <td class="border border-black px-2 py-1"><b>Class</b>: ${studentResult?.student?.className || ""}</td>
                <td class="border border-black px-2 py-1"><b>Section</b>: ${studentResult?.student?.section || ""}</td>
              </tr>
            </table>

            <!-- Academic Performance -->
            <h3 class="text-md font-semibold font-serif  mb-2 text-center">ACADEMIC PERFORMANCE</h3>
            <div class="grid grid-cols-2 gap-2">
<div>
            <div class="text-sm text-center font-serif font-semibold">First Term</div>
            <table class="w-full border border-black text-sm mb-2">
              <thead>
                <tr>
                  <th class="border text-left border-black px-2 py-1">Subjects</th>
                  <th class="border border-black px-2 py-1">Total Marks</th>
                  <th class="border border-black px-2 py-1">Obtained Marks</th>
                </tr>
              </thead>
              <tbody>
               ${firstTermTestResults
  .map((sub, index) => {
    const marks =
      sub.marks_obtained === "A" || sub.marks_obtained === "a"
        ? 0
        : Number(sub.marks_obtained) || 0;
    const total = Number(sub.totalMarks) || 0;
    const obtained = isNaN(Number(sub.marks_obtained))
      ? 0
      : Number(sub.marks_obtained);

    firstTermTotalMarks += total;
    firstTermObtainedMarks += obtained;

    percentage1 = firstTermTotalMarks
      ? (firstTermObtainedMarks / firstTermTotalMarks) * 100
      : 0;

    //  SUBJECT FALLBACK LOGIC
    const subject =
      sub.subject ||
      secondTermTestResults?.[index]?.subject ||
      "";

    return `
      <tr>
        <td class="border border-black px-2 py-1">${subject}</td>
        <td class="border text-center border-black px-2 py-1">${sub.totalMarks}</td>
        <td class="border text-center border-black px-2 py-1">
          ${isNaN(Number(sub.marks_obtained)) ? sub.marks_obtained : marks.toFixed(2)}
        </td>
      </tr>
    `;
  })
  .join("")}
                
              </tbody>
            </table>
            </div>

            <div>
            <div class="text-sm text-center font-serif font-semibold">Second Term </div>
            <table class="w-full border border-black text-sm mb-2">
              <thead>
                <tr>
                  <th class="border border-black px-2 py-1">Subjects</th>
                  <th class="border border-black px-2 py-1">Total Marks</th>
                  <th class="border border-black px-2 py-1">Obtained Marks</th>
                </tr>
              </thead>
              <tbody>
                ${testResults
                  .map((sub) => {
                    const marks =
                      sub.marks_obtained === "A" || sub.marks_obtained === "a"
                        ? 0
                        : Number(sub.marks_obtained) || 0;
                    secondTermTotalMarks += Number(sub.totalMarks) || 0;
                    secondTermObtainedMarks += isNaN(Number(sub.marks_obtained))
                      ? 0
                      : Number(sub.marks_obtained);
                      percentage2= secondTermTotalMarks ? (secondTermObtainedMarks/secondTermTotalMarks)*100 :0;
                    return `
                      <tr>
                        <td class="border text-center border-black px-2 py-1">${sub.subject}</td>
                        <td class="border text-center border-black px-2 py-1">${sub.totalMarks}</td>
                        <td class="border text-center border-black px-2 py-1">${isNaN(Number(sub.marks_obtained)) ? sub.marks_obtained : marks.toFixed(2)}</td>
                        
                      </tr>
                    `;
                  })
                  .join("")}
                
              </tbody>
            </table>
            </div>
            </div>
            <!-- Totals Marks Summary -->
            <h3 class="text-md font-semibold font-serif mt-4 mb-2 text-center">Cumulative Summary</h3>
             <table class="w-full border border-black text-sm mb-2">
              <tr class="border">
                <td class="border border-black px-2 py-1"></td>
                <td class="border text-center border-black px-2 py-1"><b>Total Marks</b></td>
                <td class="border text-center border-black px-2 py-1"><b>Obtained Marks</b></td>
                <td class="border text-center border-black px-2 py-1"><b>Percentage</b></td>
                <td class="border text-center border-black px-2 py-1"><b>Grade</b></td>
                <td class="border text-center border-black px-2 py-1"><b>Position</b></td>
                </tr>
              <tr>
                <td class="border  border-black px-2 py-1"><b>First Term</b></td>
                <td class="border text-center border-black px-2 py-1">${firstTermTotalMarks}</td>
                <td class="border text-center border-black px-2 py-1">${firstTermObtainedMarks}</td>
              <td class="border text-center border-black px-2 py-1">${(percentage1).toFixed(2)}</td>
              <td class="border text-center border-black px-2 py-1">${
                    percentage1 >= 90
                      ? "A+"
                      : percentage1 >= 80
                        ? "A"
                        : percentage1 >= 70
                          ? "B"
                          : percentage1 >= 60
                            ? "C"
                            : percentage1 >= 50
                              ? "D"
                              : percentage1 >= 40
                                ? "E"
                                : "F"
                  }</td>
                  <td class="border text-center border-black px-2 py-1"></td>
                </tr>
              <tr>
                <td class="border  border-black px-2 py-1"><b>Second Term</b></td>
                <td class="border text-center border-black px-2 py-1"><b>${secondTermTotalMarks}</b></td>
                <td class="border text-center border-black px-2 py-1"><b>${secondTermObtainedMarks}</b></td>
                <td class="border text-center border-black px-2 py-1">${percentage2.toFixed(2)}</td>
                <td class="border text-center border-black px-2 py-1">${
                    percentage2 >= 90
                      ? "A+"
                      : percentage2 >= 80
                        ? "A"
                        : percentage2 >= 70
                          ? "B"
                          : percentage2 >= 60
                            ? "C"
                            : percentage2 >= 50
                              ? "D"
                              : percentage2 >= 40
                                ? "E"
                                : "F"
                  }
                <td class="border text-center border-black px-2 py-1"></td>
              </tr>
              <tr>
                <td class="border border-black px-2 py-1"><b>Grand Total</b></td>
                <td class="border text-center border-black px-2 py-1"><b>${firstTermTotalMarks+secondTermTotalMarks}</b></td>
                <td class="border text-center border-black px-2 py-1"><b>${firstTermObtainedMarks+secondTermObtainedMarks}</b></td>
                 <td class="border text-center border-black px-2 py-1"><b>${(deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage).toFixed(2) : 0)}</b></td>
                 <td class="border text-center border-black px-2 py-1">${
                    (deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage) : 0) >= 90
                      ? "A+"
                      : (deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage) : 0) >= 80
                        ? "A"
                        : (deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage) : 0) >= 70
                          ? "B"
                          : (deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage) : 0) >= 60
                            ? "C"
                            : (deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage) : 0) >= 50
                              ? "D"
                              : (deviderForTotalPercentage > 0 ? ((percentage1 + percentage2) / deviderForTotalPercentage) : 0) >= 40
                                ? "E"
                                : "F"
                  }
                <td class="border text-center border-black px-2 py-1"><b></b></td>
                </tr>
            </table>
            

          </div>
        </div>
      </div>
    `;
  }
  htmlContent += `
    <script>
      window.onload = function() {
        setTimeout(() => window.print(), 500);
      };
    <\/script>
    </body>
  </html>
  `;
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

function printResultCards(data) {
  const printWindow = window.open("", "", "width=1000,height=700");

  let htmlContent = `
  <!DOCTYPE html>
  <html>
    <head>
      <title>Student Result Cards</title>
      <!-- Tailwind CSS CDN -->
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        @media print {
          .page-break {
            page-break-after: always;
          }
        }

        .watermark {
          position: relative;
        }

        .watermark-img {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 300px;
          opacity: 0.1;
          transform: translate(-50%, -50%);
          z-index: 0;
        }

        .watermark .content {
          position: relative;
          z-index: 1; /* text stays on top */
        }
      </style>
    </head>
    <body class="font-sans p-[2px] bg-white">
  `;

  for (const studentResult of data) {
    const testResults = Array.isArray(studentResult.record?.testResults)
      ? studentResult.record.testResults
      : [];

    const totalMarks = testResults.reduce(
      (sum, s) => sum + (Number(s.totalMarks) || 0),
      0
    );

    const obtainedMarks = testResults.reduce(
      (sum, s) =>
        sum +
        (s.marks_obtained === "A" || s.marks_obtained === "a"
          ? 0
          : Number(s.marks_obtained) || 0),
      0
    );

    const percentage = totalMarks
      ? ((obtainedMarks / totalMarks) * 100).toFixed(2)
      : 0;

    htmlContent += `
      <div class="page-break watermark">
        <img src="logo.png" class="watermark-img"/>
        <div class="min-h-[94vh] border border-black">
          <div class="p-3">
            <!-- Header -->
            <div class="flex justify-between items-center mb-2">
              <img src="/futureschoollogo.png" alt="logo" class="w-25 h-20" />
              <img src="${studentResult?.student?.photo || "/profile.jpg"}" alt="student-pic" class="w-25 h-20 object-cover rounded border" />
            </div>
 
            <div class="text-center mb-2">
              <p class="text-2xl font-serif font-bold">RESULT CARD</p>
            </div>

            <div class="text-center text-lg font-serif font-semibold mb-2">
              ${studentResult?.record?.testType?.toUpperCase() || ""}
              ${studentResult?.record?.year} -
              ${Number(studentResult?.record?.year) + 1}
            </div>

            <!-- Student Info -->
            <table class="w-full border border-black text-sm mb-2">
              <tr class="border">
                <td class="border border-black px-2 py-1"><b>Admission ID</b>: ${studentResult?.student?.registrationNo || ""}</td>
                <td class="border border-black px-2 py-1"><b>Campus</b>: ${studentResult?.student?.campusName || ""}</td>
              </tr>
              <tr>
                <td class="border border-black px-2 py-1"><b>Student's Name</b>: ${studentResult?.student?.name || ""}</td>
                <td class="border border-black px-2 py-1"><b>Father's Name</b>: ${studentResult?.student?.fatherName || ""}</td>
              </tr>
              <tr>
                <td class="border border-black px-2 py-1"><b>Class</b>: ${studentResult?.student?.className || ""}</td>
                <td class="border border-black px-2 py-1"><b>Section</b>: ${studentResult?.student?.section || ""}</td>
              </tr>
              
            </table>

            <!-- Academic Performance -->
            <h3 class="text-md font-semibold font-serif mt-6 mb-2 text-center">ACADEMIC PERFORMANCE</h3>
            <table class="w-full border border-black text-sm mb-6">
              <thead>
                <tr>
                  <th class="border text-left border-black px-2 py-1">Subjects</th>
                  <th class="border border-black px-2 py-1">Total Marks</th>
                  <th class="border border-black px-2 py-1">Obtained Marks</th>
                  <th class="border border-black px-2 py-1">Percentage</th>
                  <th class="border border-black px-2 py-1">Grade</th>
                  <th class="border border-black px-2 py-1">Remarks</th>
                </tr>
              </thead>
              <tbody>
                ${testResults
                  .map((sub) => {
                    const marks =
                      sub.marks_obtained === "A" || sub.marks_obtained === "a"
                        ? 0
                        : Number(sub.marks_obtained) || 0;
                    const percent = sub.totalMarks
                      ? ((marks / sub.totalMarks) * 100).toFixed(2)
                      : 0;

                    let grade =
                      percent >= 90
                        ? "A+"
                        : percent >= 80
                          ? "A"
                          : percent >= 70
                            ? "B"
                            : percent >= 60
                              ? "C"
                              : percent >= 50
                                ? "D"
                                : percent >= 40
                                  ? "E"
                                  : "F";

                    let remark =
                      percent >= 90
                        ? "Outstanding"
                        : percent >= 80
                          ? "Excellent"
                          : percent >= 70
                            ? "Very Good"
                            : percent >= 60
                              ? "Good"
                              : percent >= 50
                                ? "Fair"
                                : percent >= 40
                                  ? "Weak"
                                  : "Re-appear";

                    return `
                      <tr>
                        <td class="border border-black px-2 py-1">${sub.subject}</td>
                        <td class="border text-center border-black px-2 py-1">${sub.totalMarks}</td>
                        <td class="border text-center border-black px-2 py-1">${isNaN(Number(sub.marks_obtained)) ? sub.marks_obtained : marks.toFixed(2)}</td>
                        <td class="border text-center border-black px-2 py-1">${percent}%</td>
                        <td class="border text-center border-black px-2 py-1">${grade}</td>
                        <td class="border text-center border-black px-2 py-1">${remark}</td>
                      </tr>
                    `;
                  })
                  .join("")}
                <tr class="font-bold">
                  <td class="border border-black px-2 py-1">Total</td>
                  <td class="border text-center border-black px-2 py-1">${totalMarks}</td>
                  <td class="border text-center border-black px-2 py-1">${obtainedMarks.toFixed(2)}</td>
                  <td class="border text-center border-black px-2 py-1">${percentage}%</td>
                  <td class="border text-center border-black px-2 py-1">${
                    percentage >= 90
                      ? "A+"
                      : percentage >= 80
                        ? "A"
                        : percentage >= 70
                          ? "B"
                          : percentage >= 60
                            ? "C"
                            : percentage >= 50
                              ? "D"
                              : percentage >= 40
                                ? "E"
                                : "F"
                  }</td>
                  <td class="border text-center border-black px-2 py-1">${
                    percentage >= 90
                      ? "Outstanding"
                      : percentage >= 80
                        ? "Excellent"
                        : percentage >= 70
                          ? "Very Good"
                          : percentage >= 60
                            ? "Good"
                            : percentage >= 50
                              ? "Fair"
                              : percentage >= 40
                                ? "Weak"
                                : "Re-appear"
                  }</td>
                </tr>
              </tbody>
            </table>

          </div>
        </div>
      </div>
    `;
  }

  htmlContent += `
    <script>
      window.onload = function() {
        setTimeout(() => window.print(), 500);
      };
    <\/script>
    </body>
  </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
        <div className="w-10 h-10 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-lg">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Academic Records</h2>
          <p className="text-xs text-gray-500">Select session year and test term to view and print result card</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        {/* Academic Year Selection */}
        <div className="space-y-2">
          <label htmlFor="academicYear" className="block text-sm font-semibold text-gray-700">
            Academic Year
          </label>
          <select
            id="academicYear"
            name="academicYear"
            value={year}
            onChange={(e) => {
              const newYear = e.target.value;
              setYear(newYear);
              if (testType) {
                handleFetchResult(newYear, testType);
              }
            }}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr} {yr === currentYear ? '(Current)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Test Type Selection */}
        <div className="space-y-2">
          <label htmlFor="testType" className="block text-sm font-semibold text-gray-700">
            Test Type / Term
          </label>
          <select
            id="testType"
            name="testType"
            value={testType}
            onChange={(e) => {
              const newTestType = e.target.value;
              setTestType(newTestType);
              if (newTestType) {
                handleFetchResult(year, newTestType);
              }
            }}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white"
            required
          >
            <option value="" disabled>Select Test Type</option>
            <option value="First Assessment">1st Assessment</option>
            <option value="Second Assessment">2nd Assessment</option>
            <option value="Third Assessment">3rd Assessment</option>
            <option value="Fourth Assessment">4th Assessment</option>
            <option value="Fifth Assessment">5th Assessment</option>
            <option value="First Term">1st Term</option>
            <option value="Second Term">2nd Term (Annual)</option>
          </select>
        </div>
      </div>

      {/* Button to view/print result card */}
      <div className="pt-2">
        <button
          type="button"
          disabled={!testType || loading}
          onClick={() => handleFetchResult(year, testType)}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
              </svg>
              <span>Loading Result...</span>
            </>
          ) : (
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              View Result Card
            </span>
          )}
        </button>
      </div>

      {/* Awards & Achievements Section */}
      <div className="mt-8 pt-6 border-t border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🏆</span>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Awards &amp; Achievements</h3>
              <p className="text-xs text-gray-500">School competitions, positions &amp; honours earned</p>
            </div>
          </div>
          {awards.length > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {awards.length} Award{awards.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {awardsLoading ? (
          <p className="text-sm text-gray-500 py-3">Loading awards...</p>
        ) : awards.length === 0 ? (
          <div className="p-4 rounded-xl bg-gray-50 border border-dashed border-gray-200 text-sm text-gray-500">
            No competition awards recorded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {awards.map((award) => (
              <div
                key={award.id}
                className="p-4 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/70 to-white shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">{award.competitionTitle}</h4>
                    <p className="text-xs text-gray-500">
                      {award.category}
                      {award.eventDate ? ` • ${new Date(award.eventDate).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 shrink-0">
                    {award.competitionStatus}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                    {award.position}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    🏅 {award.awardStatus}
                  </span>
                </div>
                {award.remarks && (
                  <p className="text-xs text-gray-600 pt-1">{award.remarks}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Academics;
