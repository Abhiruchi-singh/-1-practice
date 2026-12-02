import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { createReview } from "../../services/reviewService";
import {
  Star,
  X,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Book,
  Hand,
  Gem,
  Check,
  MessageSquareHeart,
  ArrowLeft,
} from "lucide-react";

const FeedbackReview = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tenantId = searchParams.get("id") || 1;
  const reviewerName = searchParams.get("name") || "User";

  // Navigation State
  const [step, setStep] = useState(1);

  // Form State
  const [astrologerRating, setAstrologerRating] = useState(0);
  const [sessionRating, setSessionRating] = useState(0);
  const [privateNote, setPrivateNote] = useState("");
  const [showNote, setShowNote] = useState(true);

  const [helpfulness, setHelpfulness] = useState("");
  const [resonate, setResonate] = useState(null);

  const [otherService, setOtherService] = useState("");
  const [otherServiceText, setOtherServiceText] = useState("");

  const [nps, setNps] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleNext = () => {
    setStep((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleBack = () => {
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleClose = () => {
    navigate("/");
  };

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);

    let detailedFeedback = `Astrologer Rating: ${astrologerRating}/5\n`;
    detailedFeedback += `Session Rating: ${sessionRating}/5\n`;
    if (privateNote) detailedFeedback += `Private Note: ${privateNote}\n`;
    if (helpfulness) detailedFeedback += `Helpful: ${helpfulness}\n`;
    if (resonate !== null)
      detailedFeedback += `Resonated: ${resonate ? "Yes" : "No"}\n`;

    let requestedService = otherService;
    if (otherService === "Other" && otherServiceText) {
      requestedService += ` (${otherServiceText})`;
    }
    if (requestedService)
      detailedFeedback += `Interested In: ${requestedService}\n`;
    if (nps !== null) detailedFeedback += `NPS Score: ${nps}/10\n`;

    try {
      const payload = {
        tenantId: parseInt(tenantId),
        productId: 1,
        moduleId: null,
        featureId: null,
        rating: Math.max(astrologerRating, sessionRating) || 5, // Backward compatibility
        astrologerRating: astrologerRating,
        sessionRating: sessionRating,
        privateNote: privateNote,
        helpfulness: helpfulness,
        resonated: resonate,
        interestedIn: requestedService,
        npsScore: nps,
        title: "Session Reflection Completed",
        reviewText: detailedFeedback.trim(),
        reviewerName,
      };

      const response = await createReview(payload);

      if (
        response &&
        (response.responseCode === "00" ||
          response.status === "success" ||
          response.data)
      ) {
        navigate("/");
      } else {
        setError(response?.responseMessage || "Failed to submit feedback.");
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred while submitting.");
      setIsSubmitting(false);
    }
  };

  const TopBar = () => (
    <div className="flex items-center justify-between mb-8">
      {step > 1 ? (
        <button
          onClick={handleBack}
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
      ) : (
        <button
          onClick={handleClose}
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <X size={20} />
        </button>
      )}
      <div className="flex gap-1.5 h-1.5 flex-1 mx-6 items-center">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`h-full flex-1 rounded-full ${s <= step ? "bg-indigo-600" : "bg-slate-200"}`}
          />
        ))}
      </div>
      <div className="w-8 flex justify-end">
        {step > 1 && (
          <button
            onClick={handleClose}
            className="p-2 -mr-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        )}
      </div>
    </div>
  );

  const Step1 = () => (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <TopBar />
      <div className="mb-10 text-center md:text-left">
        <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-600 font-bold uppercase tracking-widest text-[10px] px-3 py-1.5 rounded-full mb-4">
          <MessageSquareHeart size={12} />
          Completion
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
          A moment for clarity.
        </h1>
        <p className="text-slate-500 text-sm md:text-base leading-relaxed max-w-sm">
          Your feedback helps us tailor the best possible experience for your
          next journey.
        </p>
      </div>

      <div className="space-y-4 mb-10">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-slate-900 font-extrabold mb-4">
            Rate your Astrologer
          </p>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                onClick={() => setAstrologerRating(star)}
                size={36}
                className={`cursor-pointer transition-all hover:scale-110 active:scale-95 ${
                  star <= astrologerRating
                    ? "text-yellow-400 fill-yellow-400"
                    : "text-slate-200 fill-transparent hover:text-slate-300"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-slate-900 font-extrabold mb-4">
            Rate your Session
          </p>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                onClick={() => setSessionRating(star)}
                size={36}
                className={`cursor-pointer transition-all hover:scale-110 active:scale-95 ${
                  star <= sessionRating
                    ? "text-indigo-500 fill-indigo-500"
                    : "text-slate-200 fill-transparent hover:text-slate-300"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {showNote && (
          <div className="animate-in fade-in slide-in-from-top-2">
            <textarea
              className="w-full bg-slate-50 border border-slate-200 rounded-3xl p-5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-none text-slate-900 placeholder:text-slate-400 transition-all font-medium"
              rows="3"
              placeholder="Write your private note here..."
              value={privateNote}
              onChange={(e) => setPrivateNote(e.target.value)}
            />
          </div>
        )}

        <button
          onClick={handleNext}
          disabled={astrologerRating === 0 || sessionRating === 0}
          className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 disabled:cursor-not-allowed"
        >
          Continue
        </button>

        {!showNote && (
          <button
            onClick={() => setShowNote(true)}
            className="w-full text-slate-500 font-bold text-sm py-2 hover:text-indigo-600 transition-colors"
          >
            + Add a private note
          </button>
        )}
      </div>
    </div>
  );

  const Step2 = () => (
    <div className="animate-in fade-in slide-in-from-right-8 duration-500">
      <TopBar />
      <div className="mb-10 text-center md:text-left">
        <span className="text-indigo-600 font-bold uppercase tracking-widest text-[10px] block mb-2">
          Stage 2
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
          Session Impact
        </h1>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm mb-6">
        <div className="flex items-start justify-between mb-8">
          <p className="text-slate-900 font-extrabold text-lg max-w-[200px] leading-tight">
            How helpful was your session?
          </p>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="space-y-3">
          {["Extremely", "Very", "Somewhat", "Not at all"].map((option) => (
            <button
              key={option}
              onClick={() => setHelpfulness(option)}
              className={`w-full text-left py-4 px-6 rounded-2xl text-sm font-bold transition-all border-2 ${
                helpfulness === option
                  ? "bg-indigo-50 border-indigo-500 text-indigo-700"
                  : "bg-slate-50 border-transparent text-slate-600 hover:bg-slate-100 hover:border-slate-200"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-slate-900 rounded-3xl p-6 md:p-8 shadow-xl shadow-slate-900/10 mb-8 relative overflow-hidden">
        {/* Subtle decorative elements matching SaaS style */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />

        <p className="text-white font-extrabold text-lg mb-8 max-w-[220px] leading-tight relative z-10">
          Did the insights resonate with you?
        </p>

        <div className="flex gap-4 relative z-10">
          <button
            onClick={() => setResonate(true)}
            className={`flex-1 py-4 flex items-center justify-center gap-2 rounded-2xl font-bold transition-all border-2 ${
              resonate === true
                ? "bg-white border-white text-slate-900 shadow-lg"
                : "bg-white/5 border-white/10 text-white hover:bg-white/10"
            }`}
          >
            <ThumbsUp
              size={18}
              className={resonate === true ? "fill-slate-900" : ""}
            />{" "}
            Yes
          </button>
          <button
            onClick={() => setResonate(false)}
            className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-bold transition-all border-2 ${
              resonate === false
                ? "bg-red-500 border-red-500 text-white shadow-lg"
                : "bg-transparent text-slate-300 border-white/20 hover:bg-white/5 hover:text-white"
            }`}
          >
            <ThumbsDown
              size={18}
              className={resonate === false ? "fill-white" : ""}
            />{" "}
            No
          </button>
        </div>
      </div>

      <button
        onClick={handleNext}
        disabled={!helpfulness || resonate === null}
        className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 disabled:cursor-not-allowed mb-8"
      >
        Continue
      </button>
    </div>
  );

  const Step3 = () => {
    const services = [
      {
        id: "Tarot Reading",
        title: "Tarot Reading",
        subtitle: "Symbolic Guidance",
        icon: Book,
        color: "text-violet-600",
        bg: "bg-violet-100",
      },
      {
        id: "Palmistry",
        title: "Palmistry",
        subtitle: "Hand-drawn Destiny",
        icon: Hand,
        color: "text-amber-600",
        bg: "bg-amber-100",
      },
      {
        id: "Crystal Healing",
        title: "Crystal Healing",
        subtitle: "Vibrational Balance",
        icon: Gem,
        color: "text-emerald-600",
        bg: "bg-emerald-100",
      },
    ];

    return (
      <div className="animate-in fade-in slide-in-from-right-8 duration-500">
        <TopBar />
        <div className="mb-10 text-center md:text-left">
          <span className="text-indigo-600 font-bold uppercase tracking-widest text-[10px] block mb-2">
            Stage 3
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-3">
            What other services would you like to see?
          </h1>
          <p className="text-slate-500 text-sm leading-relaxed max-w-sm">
            Help us curate the future of our offerings by sharing your unique
            interests.
          </p>
        </div>

        <div className="space-y-4 mb-10">
          {services.map((svc) => (
            <button
              key={svc.id}
              onClick={() => setOtherService(svc.id)}
              className={`w-full bg-white p-5 rounded-3xl flex items-center justify-between text-left transition-all border-2 shadow-sm ${
                otherService === svc.id
                  ? "border-indigo-500 ring-4 ring-indigo-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${svc.bg} ${svc.color}`}
                >
                  <svc.icon size={22} />
                </div>
                <div>
                  <h3 className="text-slate-900 font-extrabold mb-0.5">
                    {svc.title}
                  </h3>
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    {svc.subtitle}
                  </p>
                </div>
              </div>
              <div
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  otherService === svc.id
                    ? "border-indigo-600 bg-indigo-600"
                    : "border-slate-300"
                }`}
              >
                {otherService === svc.id && (
                  <Check size={14} className="text-white" strokeWidth={3} />
                )}
              </div>
            </button>
          ))}

          {/* Special 'Other' Card */}
          <div
            className={`w-full bg-slate-50 p-5 rounded-3xl text-left transition-all border-2 hover:border-slate-300 ${
              otherService === "Other"
                ? "border-indigo-500 bg-white ring-4 ring-indigo-50"
                : "border-slate-200"
            }`}
          >
            <h3
              className="text-slate-900 font-extrabold mb-3 cursor-pointer"
              onClick={() => setOtherService("Other")}
            >
              Other Services
            </h3>
            <input
              type="text"
              placeholder="Tell us what you're looking for..."
              value={otherServiceText}
              onChange={(e) => {
                setOtherService("Other");
                setOtherServiceText(e.target.value);
              }}
              onFocus={() => setOtherService("Other")}
              className="w-full bg-transparent border-b-2 border-slate-200 pb-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-600 transition-colors"
            />
          </div>
        </div>

        <button
          onClick={handleNext}
          disabled={!otherService}
          className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 disabled:cursor-not-allowed mb-8"
        >
          Continue
        </button>
      </div>
    );
  };

  const Step4 = () => (
    <div className="animate-in fade-in slide-in-from-right-8 duration-500">
      <TopBar />
      <div className="mb-10 text-center md:text-left">
        <span className="text-indigo-600 font-bold uppercase tracking-widest text-[10px] block mb-2">
          Final Step
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
          Spreading the Light
        </h1>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm mb-6">
        <div className="mb-8">
          <p className="text-slate-900 text-lg font-extrabold leading-tight mb-2">
            How likely are you to recommend our services to a friend or
            colleague?
          </p>
          <p className="text-sm text-slate-500">
            From 0 (Not likely) to 10 (Very likely)
          </p>
        </div>

        <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-2xl mb-4 overflow-x-auto gap-1.5 scrollbar-none border border-slate-100">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
            <button
              key={num}
              onClick={() => setNps(num)}
              className={`flex-shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-xl text-sm font-extrabold transition-all border-2 ${
                nps === num
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-200 scale-110"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
              }`}
            >
              {num}
            </button>
          ))}
        </div>

        <div className="flex justify-between text-[10px] uppercase tracking-widest font-bold text-slate-400">
          <span>Not at all</span>
          <span>Absolutely</span>
        </div>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-white rounded-3xl p-8 mb-8 border border-indigo-100/50">
        <div className="text-center">
          <span className="text-5xl text-indigo-200 font-serif leading-none block -mt-4 mb-2">
            "
          </span>
          <p className="text-slate-600 font-medium italic leading-relaxed text-sm mb-4">
            Your feedback helps us curate a more intentional experience for
            everyone in our community. Thank you for your honesty.
          </p>
        </div>
      </div>

      <div className="bg-slate-900 rounded-3xl p-8 shadow-xl shadow-slate-900/10 text-center mb-8 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #6366f1 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />
        <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-500/20 relative z-10">
          <Check size={28} className="text-white" strokeWidth={3} />
        </div>
        <h2 className="text-white text-2xl font-extrabold mb-3 relative z-10">
          Gratitude.
        </h2>
        <p className="text-slate-400 text-sm leading-relaxed mb-8 max-w-[250px] mx-auto relative z-10">
          Your journey of reflection for today is complete. We've saved these
          insights securely.
        </p>

        {error && (
          <div className="text-red-500 text-sm mb-6 bg-red-500/10 p-3 rounded-xl border border-red-500/20 relative z-10">
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={isSubmitting || nps === null}
          className="w-full bg-white text-slate-900 py-4 rounded-2xl font-extrabold shadow-lg hover:bg-slate-50 transition-all disabled:opacity-50 disabled:shadow-none relative z-10 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin" />{" "}
              Saving...
            </>
          ) : (
            "Return to Dashboard"
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f7ff] flex items-start justify-center p-4 md:p-8 font-sans selection:bg-indigo-100 pb-20 overflow-x-hidden">
      <div className="max-w-xl w-full relative">
        {step === 1 && Step1()}
        {step === 2 && Step2()}
        {step === 3 && Step3()}
        {step === 4 && Step4()}
      </div>
    </div>
  );
};

export default FeedbackReview;
