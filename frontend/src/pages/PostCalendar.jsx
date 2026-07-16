import React, { useState, useEffect } from "react";
import { postService } from "../services/api";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock } from "lucide-react";

export default function PostCalendar() {
  const [posts, setPosts] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [selectedDayPosts, setSelectedDayPosts] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await postService.getPosts();
        setPosts(res);
      } catch (err) {
        console.error("Failed to fetch posts for calendar:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, []);

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDayPosts([]);
    setSelectedDate(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDayPosts([]);
    setSelectedDate(null);
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const calendarCells = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(new Date(year, month, d));
  }

  const getPostsForDate = (date) => {
    if (!date) return [];
    return posts.filter((p) => {
      const pDate = new Date(p.scheduled_time);
      return (
        pDate.getDate() === date.getDate() &&
        pDate.getMonth() === date.getMonth() &&
        pDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const handleDayClick = (date) => {
    if (!date) return;
    const dayPosts = getPostsForDate(date);
    setSelectedDayPosts(dayPosts);
    setSelectedDate(date);
  };

  const getStatusBadge = (status) => {
    switch (status.toUpperCase()) {
      case "POSTED":
        return "bg-green-50 text-green-700 border border-green-200";
      case "SCHEDULED":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      case "FAILED":
        return "bg-red-50 text-red-700 border border-red-200";
      default:
        return "bg-gray-55 text-gray-600 border border-gray-200";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight m-0">Content Calendar</h1>
        <p className="text-sm text-gray-500 mt-1">
          Review your upcoming publishing pipeline and schedule visually.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Calendar Grid (8 columns on desktop) */}
        <div className="lg:col-span-8 bg-white border border-gray-200 rounded-xl p-6 space-y-6 shadow-sm">
          {/* Calendar Header Controls */}
          <div className="flex justify-between items-center pb-4 border-b border-gray-100">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2 uppercase tracking-wider">
              <CalendarIcon size={16} className="text-black" />
              {monthNames[month]} {year}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="p-1.5 bg-white border border-gray-200 hover:bg-gray-55 rounded-lg text-gray-700 transition-all shadow-sm"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={nextMonth}
                className="p-1.5 bg-white border border-gray-200 hover:bg-gray-55 rounded-lg text-gray-700 transition-all shadow-sm"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Weekday Names */}
          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-bold text-linkedin-blue uppercase tracking-widest bg-linkedin-blue-light/35 py-2.5 rounded-lg border border-linkedin-blue/10">
            <span className="text-red-500">Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span className="text-red-500">Sat</span>
          </div>

          {/* Monthly Days Matrix */}
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-2">
              <div className="h-8 w-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-gray-505">Loading posting schedule...</p>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((cellDate, idx) => {
                const dayPosts = cellDate ? getPostsForDate(cellDate) : [];
                const isSelected = selectedDate && cellDate && selectedDate.toDateString() === cellDate.toDateString();
                const isToday = cellDate && cellDate.toDateString() === new Date().toDateString();

                const hasFailed = dayPosts.some(p => p.status.toUpperCase() === "FAILED");
                const hasScheduled = dayPosts.some(p => p.status.toUpperCase() === "SCHEDULED");
                const hasPosted = dayPosts.some(p => p.status.toUpperCase() === "POSTED");

                let dayBoxClass = "bg-white border-linkedin-border-light hover:bg-linkedin-bg/30 hover:border-linkedin-border-mid";
                
                if (cellDate) {
                  if (isSelected) {
                    dayBoxClass = "bg-linkedin-blue-light/50 border-linkedin-blue shadow-md scale-[1.02] ring-2 ring-linkedin-blue/20";
                  } else if (isToday) {
                    dayBoxClass = "bg-linkedin-blue-light/60 border-linkedin-blue/40 hover:bg-linkedin-blue-light/80 hover:scale-[1.02] shadow-sm";
                  } else if (dayPosts.length > 0) {
                    if (hasFailed) {
                      dayBoxClass = "bg-gradient-to-br from-white to-red-50/50 border-red-200 hover:to-red-100/40 hover:border-red-300 hover:scale-[1.02] shadow-sm";
                    } else if (hasScheduled) {
                      dayBoxClass = "bg-gradient-to-br from-white to-amber-50/50 border-amber-250 hover:to-amber-100/40 hover:border-amber-300 hover:scale-[1.02] shadow-sm";
                    } else if (hasPosted) {
                      dayBoxClass = "bg-gradient-to-br from-white to-green-50/50 border-green-200 hover:to-green-100/40 hover:border-green-300 hover:scale-[1.02] shadow-sm";
                    }
                  } else {
                    dayBoxClass = "bg-white border-linkedin-border-light hover:bg-linkedin-bg/40 hover:border-linkedin-border-mid hover:scale-[1.01]";
                  }
                }

                return (
                  <div
                    key={idx}
                    onClick={() => handleDayClick(cellDate)}
                    className={`min-h-[80px] p-2 rounded-xl border transition-all duration-200 select-none cursor-pointer flex flex-col justify-between ${
                      !cellDate ? "bg-transparent border-transparent pointer-events-none" : dayBoxClass
                    }`}
                  >
                    {cellDate ? (
                      <>
                        <span
                          className={`text-xs font-bold ${
                            isToday
                              ? "text-linkedin-blue underline underline-offset-4 decoration-2"
                              : isSelected
                              ? "text-linkedin-text-primary font-extrabold"
                              : dayPosts.length > 0
                              ? "text-gray-800 font-bold"
                              : "text-gray-400"
                          }`}
                        >
                          {cellDate.getDate()}
                        </span>
                        
                        {/* Post count / indicators */}
                        {dayPosts.length > 0 && (
                          <div className="space-y-1 mt-2">
                            {dayPosts.slice(0, 2).map((post) => (
                              <div
                                key={post.id}
                                className={`text-[8px] px-1.5 py-0.5 rounded truncate font-semibold border ${
                                  post.status.toUpperCase() === "POSTED"
                                    ? "bg-linkedin-success-bg text-linkedin-success border-linkedin-success/20"
                                    : post.status.toUpperCase() === "FAILED"
                                    ? "bg-linkedin-error-bg text-linkedin-error border-linkedin-error/20"
                                    : "bg-amber-50 text-amber-700 border-amber-250/30"
                                }`}
                              >
                                {post.title}
                              </div>
                            ))}
                            {dayPosts.length > 2 && (
                              <div className="text-[8px] text-linkedin-text-secondary text-center font-bold">
                                +{dayPosts.length - 2} more
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Day Details Panel (4 columns on desktop) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-linkedin-border-light rounded-xl p-6 min-h-[380px] space-y-4 shadow-sm">
            <h3 className="text-xs font-bold text-linkedin-text-primary uppercase tracking-wider pb-3 border-b border-linkedin-border-light">
              Agenda Details
            </h3>

            {!selectedDate ? (
              <div className="text-center text-linkedin-text-secondary py-12 flex flex-col items-center justify-center">
                <CalendarIcon size={22} className="text-linkedin-border-mid mb-2" />
                <p className="text-xs leading-normal">Select a date on the calendar to view scheduled content.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-xs font-bold text-linkedin-text-primary uppercase tracking-wider border-b border-linkedin-border-light pb-2">
                  {selectedDate.toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>

                {selectedDayPosts.length === 0 ? (
                  <p className="text-xs text-linkedin-text-secondary italic">No publications planned for this day.</p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {selectedDayPosts.map((post) => (
                      <div
                        key={post.id}
                        className="p-3 bg-linkedin-bg/30 border border-linkedin-border-light rounded-xl space-y-2 hover:border-linkedin-border-mid transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                      >
                        <div className="flex justify-between items-center">
                          <span className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase border ${getStatusBadge(post.status)}`}>
                            {post.status}
                          </span>
                          <span className="text-[10px] text-linkedin-text-secondary flex items-center gap-1 font-semibold">
                            <Clock size={10} className="text-linkedin-text-secondary opacity-70" />
                            {new Date(post.scheduled_time).toLocaleTimeString(undefined, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-linkedin-text-primary leading-tight m-0">{post.title}</h4>
                        <p className="text-[11px] text-linkedin-text-secondary line-clamp-2 leading-relaxed m-0">{post.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
