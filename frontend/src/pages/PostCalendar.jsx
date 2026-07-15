import React, { useState, useEffect } from "react";
import { postService } from "../services/api";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, CheckCircle } from "lucide-react";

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

  // Create calendar cells array
  const calendarCells = [];
  // Empty spaces for previous month's padding
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  // Current month's days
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
        return "bg-green-500/20 text-green-400 border border-green-500/20";
      case "SCHEDULED":
        return "bg-amber-500/20 text-amber-400 border border-amber-500/20";
      case "FAILED":
        return "bg-red-500/20 text-red-400 border border-red-500/20";
      default:
        return "bg-gray-500/20 text-gray-400 border border-gray-500/20";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight m-0">Content Calendar</h1>
        <p className="text-sm text-gray-400 mt-1">
          Review your upcoming publishing pipeline and schedule visually.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Calendar Grid (8 columns on desktop) */}
        <div className="lg:col-span-8 glass-card border border-white/[0.08] p-6 space-y-6">
          {/* Calendar Header Controls */}
          <div className="flex justify-between items-center pb-4 border-b border-white/5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CalendarIcon size={18} className="text-purple-400" />
              {monthNames[month]} {year}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="p-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-gray-300 transition-all"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={nextMonth}
                className="p-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-gray-300 transition-all"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Weekday Names */}
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-gray-500 uppercase tracking-widest">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Monthly Days Matrix */}
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-3">
              <div className="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-gray-500">Loading posting schedule...</p>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((cellDate, idx) => {
                const dayPosts = cellDate ? getPostsForDate(cellDate) : [];
                const isSelected = selectedDate && cellDate && selectedDate.toDateString() === cellDate.toDateString();
                const isToday = cellDate && cellDate.toDateString() === new Date().toDateString();

                return (
                  <div
                    key={idx}
                    onClick={() => handleDayClick(cellDate)}
                    className={`min-h-[80px] p-2 rounded-xl border transition-all select-none cursor-pointer flex flex-col justify-between ${
                      !cellDate
                        ? "bg-transparent border-transparent pointer-events-none"
                        : isSelected
                        ? "bg-purple-600/10 border-purple-500 shadow-lg shadow-purple-500/5"
                        : isToday
                        ? "bg-blue-600/10 border-blue-500"
                        : "bg-white/[0.01] border-white/[0.04] hover:bg-white/[0.03] hover:border-white/[0.1]"
                    }`}
                  >
                    {cellDate ? (
                      <>
                        <span
                          className={`text-xs font-bold ${
                            isToday ? "text-blue-400" : isSelected ? "text-purple-400" : "text-gray-400"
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
                                className={`text-[9px] px-1.5 py-0.5 rounded truncate font-medium ${
                                  post.status.toUpperCase() === "POSTED"
                                    ? "bg-green-500/10 text-green-400 border border-green-500/10"
                                    : post.status.toUpperCase() === "FAILED"
                                    ? "bg-red-500/10 text-red-400 border border-red-500/10"
                                    : "bg-amber-500/10 text-amber-400 border border-amber-500/10"
                                }`}
                              >
                                {post.title}
                              </div>
                            ))}
                            {dayPosts.length > 2 && (
                              <div className="text-[8px] text-gray-500 text-center font-bold">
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
          <div className="glass-card border border-white/[0.08] p-6 min-h-[380px] space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-3 border-b border-white/5">
              Agenda Details
            </h3>

            {!selectedDate ? (
              <div className="text-center text-gray-500 py-12 flex flex-col items-center justify-center">
                <CalendarIcon size={24} className="text-gray-600 mb-2" />
                <p className="text-xs">Select a date on the calendar to view scheduled content.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-purple-400">
                  {selectedDate.toLocaleDateString(undefined, {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>

                {selectedDayPosts.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">No publications planned for this day.</p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {selectedDayPosts.map((post) => (
                      <div
                        key={post.id}
                        className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-xl space-y-2 hover:bg-white/[0.04] transition-all"
                      >
                        <div className="flex justify-between items-center">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${getStatusBadge(post.status)}`}>
                            {post.status}
                          </span>
                          <span className="text-[10px] text-gray-500 flex items-center gap-1">
                            <Clock size={10} />
                            {new Date(post.scheduled_time).toLocaleTimeString(undefined, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-white leading-tight">{post.title}</h4>
                        <p className="text-[11px] text-gray-400 line-clamp-2">{post.content}</p>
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
