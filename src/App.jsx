import React, { useState } from "react";
import "./App.css";

export default function App() {
  const [age, setAge] = useState("");
  const [sex, setSex] = useState("female");
  const [unit, setUnit] = useState("kg");
  const [weight, setWeight] = useState("");
  const [goal, setGoal] = useState("maintain");
  const [activity, setActivity] = useState("moderate");
  const [currentProtein, setCurrentProtein] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const inputBase =
    "w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm";

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    const ageNum = Number(age);
    const weightNum = Number(weight);
    const currentProtNum = Number(currentProtein);

    if (!ageNum || ageNum < 16) {
      setError("Please enter a valid age (16+).");
      return;
    }

    if (!weightNum || weightNum <= 0) {
      setError("Please enter a realistic body weight.");
      return;
    }

    if (!currentProtNum || currentProtNum <= 0) {
      setError("Please enter your current daily protein intake in grams.");
      return;
    }

    const weightKg = unit === "kg" ? weightNum : weightNum * 0.453592;

    const analysis = buildProteinTarget({
      age: ageNum,
      sex,
      weightKg,
      currentProtNum,
      goal,
      activity,
    });

    setResult(analysis);
  };

  const buildProteinTarget = ({
    age,
    sex,
    weightKg,
    currentProtNum,
    goal,
    activity,
  }) => {
    // 1. Choose base g/kg range based on goal
    let minPerKg = 1.2;
    let maxPerKg = 1.6;

    if (goal === "fatLoss") {
      minPerKg = 1.6;
      maxPerKg = 2.2;
    } else if (goal === "muscleGain") {
      minPerKg = 1.6;
      maxPerKg = 2.0;
    } else if (goal === "health") {
      minPerKg = 1.2;
      maxPerKg = 1.8;
    }

    // 2. Adjust for age (older adults -> higher per kg)
    if (age >= 60) {
      minPerKg += 0.2;
      maxPerKg += 0.2;
    }

    // 3. Adjust for activity level
    if (activity === "moderate") {
      minPerKg += 0.1;
      maxPerKg += 0.1;
    } else if (activity === "high") {
      minPerKg += 0.2;
      maxPerKg += 0.2;
    }

    // small male bump (not huge)
    if (sex === "male") {
      minPerKg += 0.05;
      maxPerKg += 0.05;
    }

    // clamp sensible bounds
    minPerKg = Math.max(1.0, Math.min(minPerKg, 2.2));
    maxPerKg = Math.max(minPerKg + 0.1, Math.min(maxPerKg, 2.4));

    const targetMin = Math.round(minPerKg * weightKg);
    const targetMax = Math.round(maxPerKg * weightKg);

    const currentPerKg = currentProtNum / weightKg;

    const zone = classifyZone(currentProtNum, targetMin, targetMax);
    const interpretation = interpretZone(zone, goal);
    const tips = buildTips(zone, goal);

    return {
      input: {
        age,
        sex,
        weightKg: Number(weightKg.toFixed(1)),
        goal,
        activity,
        currentProtein: currentProtNum,
      },
      targets: {
        min: targetMin,
        max: targetMax,
        minPerKg: Number(minPerKg.toFixed(2)),
        maxPerKg: Number(maxPerKg.toFixed(2)),
        currentPerKg: Number(currentPerKg.toFixed(2)),
      },
      zone,
      interpretation,
      tips,
    };
  };

  const classifyZone = (current, min, max) => {
    if (current < min * 0.8) {
      return {
        level: "low",
        label: "Below Suggested Range",
      };
    }
    if (current >= min * 0.8 && current < min) {
      return {
        level: "slightlyLow",
        label: "Slightly Below Range",
      };
    }
    if (current >= min && current <= max) {
      return {
        level: "within",
        label: "Within Suggested Range",
      };
    }
    if (current > max && current <= max * 1.3) {
      return {
        level: "above",
        label: "Above Suggested Range",
      };
    }
    return {
      level: "wellAbove",
      label: "Well Above Suggested Range",
    };
  };

  const interpretZone = (zone, goal) => {
    const goalTextMap = {
      maintain: "weight maintenance and everyday health",
      fatLoss: "fat-loss and muscle-retention goals",
      muscleGain: "muscle gain and strength goals",
      health: "general health, ageing, and recovery",
    };
    const goalText = goalTextMap[goal] || "your goals";

    switch (zone.level) {
      case "low":
        return (
          "Your current protein intake is well below this rough target band. " +
          "For " +
          goalText +
          ", a higher intake is usually more supportive of muscle, recovery, and fullness."
        );
      case "slightlyLow":
        return (
          "You’re not far under the rough band. Small increases—especially at meals that are currently low in protein—" +
          "might be enough to bring you into a more supportive range."
        );
      case "within":
        return (
          "Your current intake falls inside this suggested band. That doesn’t mean it’s perfect, " +
          "but you’re broadly in a range that can support " +
          goalText +
          " for many people."
        );
      case "above":
        return (
          "You’re somewhat above this suggested band. Many people tolerate this level fine, " +
          "but going even higher rarely adds extra benefit if calories or other nutrients are squeezed out."
        );
      case "wellAbove":
        return (
          "You’re well above this rough band. Some people choose very high protein, but it may not add much benefit " +
          "beyond a solid, moderate-to-high intake. Make sure you still have room for carbs, fats, and micronutrients."
        );
      default:
        return "";
    }
  };

  const buildTips = (zone, goal) => {
    const general = [
      "Spread protein across the day (e.g., 2–4 meals/snacks with a meaningful protein source).",
      "Include a mix of sources: eggs, dairy, poultry, fish, meat, tofu, tempeh, lentils, beans, and yogurt, depending on your preferences.",
      "If you have kidney disease or other medical conditions, talk with a healthcare professional about appropriate protein levels.",
    ];

    switch (zone.level) {
      case "low":
        return [
          "Start by adding 10–20 g of protein to one or two meals (e.g., extra yogurt, an egg, some beans, or a small protein shake).",
          "Focus on convenience: pre-cooked proteins, canned fish, or ready-to-eat options can make it easier.",
          ...general,
        ];
      case "slightlyLow":
        return [
          "Look for the meal with the least protein and bump it up slightly (e.g., add cottage cheese, nuts, or legumes).",
          "You might also add a small protein snack between two meals.",
          ...general,
        ];
      case "within":
        return [
          "Keep an eye on how you feel: energy, hunger, recovery, and performance are good guides.",
          "You can flex protein up or down a bit day-to-day as long as your weekly pattern stays similar.",
          ...general,
        ];
      case "above":
        return [
          "If you enjoy this intake and feel good, it may be fine—just make sure you’re not crowding out fruits, vegetables, and carbs or fats you need.",
          "You could experiment with slightly lowering protein and shifting some calories toward carbs or fats to see how you feel.",
          ...general,
        ];
      case "wellAbove":
        return [
          "Consider whether your intake is high mainly because of habits (e.g., multiple large protein shakes) rather than need.",
          "You might test a slightly lower intake while keeping protein at each meal, and check if you notice any difference.",
          ...general,
        ];
      default:
        return general;
    }
  };

  const badgeClass = (level) => {
    switch (level) {
      case "low":
        return "bg-red-100 text-red-700";
      case "slightlyLow":
        return "bg-orange-100 text-orange-700";
      case "within":
        return "bg-emerald-100 text-emerald-700";
      case "above":
        return "bg-sky-100 text-sky-700";
      case "wellAbove":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center py-10 px-4">
      <div className="w-full max-w-md bg-white shadow-md rounded-xl p-6">
        <h2 className="text-2xl font-semibold text-center mb-2">
          Protein Target Checker
        </h2>
        <p className="text-gray-500 text-sm text-center mb-5">
          Compare your current daily protein intake to a simple goal- and
          activity-aware target band. Educational only and{" "}
          <span className="font-semibold">not</span> medical or dietetic advice.
        </p>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Age + Sex */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium block">Age (years)</label>
              <input
                className={inputBase}
                type="number"
                placeholder="e.g. 30"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium block">Sex</label>
              <select
                className={inputBase}
                value={sex}
                onChange={(e) => setSex(e.target.value)}
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other / Prefer not to say</option>
              </select>
            </div>
          </div>

          {/* Weight + Unit */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium block">Body weight</label>
              <input
                className={inputBase}
                type="number"
                placeholder="e.g. 70"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium block">Unit</label>
              <select
                className={inputBase}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="kg">kg</option>
                <option value="lb">lb</option>
              </select>
            </div>
          </div>

          {/* Goal + Activity */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium block">
                Main goal focus
              </label>
              <select
                className={inputBase}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              >
                <option value="maintain">Maintain weight</option>
                <option value="fatLoss">Fat loss / leaner</option>
                <option value="muscleGain">Muscle / strength gain</option>
                <option value="health">General health / ageing</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium block">
                Weekly activity
              </label>
              <select
                className={inputBase}
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
              >
                <option value="low">
                  Mostly sedentary (few short walks)
                </option>
                <option value="moderate">
                  Some activity (2–4 light/moderate sessions)
                </option>
                <option value="high">
                  Frequent training / physically active job
                </option>
              </select>
            </div>
          </div>

          {/* Current protein */}
          <div className="space-y-1">
            <label className="text-sm font-medium block">
              Current average protein intake (per day)
            </label>
            <input
              className={inputBase}
              type="number"
              placeholder="e.g. 90"
              value={currentProtein}
              onChange={(e) => setCurrentProtein(e.target.value)}
              required
            />
            <p className="text-[11px] text-gray-400">
              Estimate from a typical day or tracking app; enter grams per day.
            </p>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-sm transition"
          >
            Check Protein Target
          </button>
        </form>

        {/* ERROR */}
        {error && (
          <p className="mt-4 bg-red-100 text-red-600 p-3 rounded-lg text-sm">
            {error}
          </p>
        )}

        {/* RESULT */}
        {result && (
          <div className="bg-gray-50 p-4 rounded-lg shadow-inner mt-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-medium">Your Protein Snapshot</h3>
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${badgeClass(
                  result.zone.level
                )}`}
              >
                {result.zone.label}
              </span>
            </div>

            {/* Numbers summary */}
            <div className="text-xs text-gray-500 mb-3 space-y-1">
              <p>
                Current intake:{" "}
                <span className="font-semibold">
                  {result.input.currentProtein} g/day (
                  {result.targets.currentPerKg} g/kg)
                </span>
              </p>
              <p>
                Suggested band:{" "}
                <span className="font-semibold">
                  {result.targets.min}–{result.targets.max} g/day
                </span>{" "}
                (
                <span className="font-semibold">
                  {result.targets.minPerKg}–{result.targets.maxPerKg} g/kg
                </span>
                ).
              </p>
              <p>
                Weight used for calculation:{" "}
                <span className="font-semibold">
                  {result.input.weightKg} kg
                </span>
              </p>
            </div>

            <p className="text-sm text-gray-700 mb-2">
              {result.interpretation}
            </p>

            {result.tips?.length > 0 && (
              <>
                <h4 className="text-sm font-semibold mb-1">
                  How to use this:
                </h4>
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {result.tips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </>
            )}

            <hr className="my-3" />

            <p className="text-[11px] text-gray-400">
              This checker uses simple ranges from fitness/nutrition practice and
              cannot replace personalized advice, especially if you have kidney
              disease or other medical conditions. Always follow guidance from
              your healthcare team or registered dietitian.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
