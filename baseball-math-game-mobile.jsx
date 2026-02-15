import React, { useState, useEffect } from 'react';
import { Award, Settings, User, Play } from 'lucide-react';

const BaseballMathGame = () => {
  const [gameState, setGameState] = useState('title');
  const [currentProfile, setCurrentProfile] = useState(null);
  const [profiles] = useState([
    { id: 1, name: 'プレイヤー1' }
  ]);
  
  const [settings, setSettings] = useState({
    addition: true,
    subtraction: true,
    multiplication: false,
    division: false,
    digits: 2,
    timeLimit: 'standard',
  });

  const [inning, setInning] = useState(1);
  const [isTopInning, setIsTopInning] = useState(true);
  const [outs, setOuts] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [runners, setRunners] = useState({ first: false, second: false, third: false });
  
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [startTime, setStartTime] = useState(null);
  const [questionHistory, setQuestionHistory] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [batAnimation, setBatAnimation] = useState(false);
  const [hitType, setHitType] = useState(null);
  const [ballAnimation, setBallAnimation] = useState(false);
  const [ballPosition, setBallPosition] = useState({ x: 0, y: 0 });

  const generateQuestion = () => {
    const types = [];
    if (settings.addition) types.push('addition');
    if (settings.subtraction) types.push('subtraction');
    if (settings.multiplication) types.push('multiplication');
    if (settings.division) types.push('division');
    
    const type = types[Math.floor(Math.random() * types.length)];
    let num1, num2, answer;
    const maxNum = settings.digits === 1 ? 9 : settings.digits === 2 ? 99 : 999;
    
    switch(type) {
      case 'addition':
        num1 = Math.floor(Math.random() * maxNum) + 1;
        num2 = Math.floor(Math.random() * maxNum) + 1;
        answer = num1 + num2;
        return { num1, num2, operator: '+', answer, type };
      case 'subtraction':
        num1 = Math.floor(Math.random() * maxNum) + 10;
        num2 = Math.floor(Math.random() * num1) + 1;
        answer = num1 - num2;
        return { num1, num2, operator: '-', answer, type };
      case 'multiplication':
        num1 = Math.floor(Math.random() * 9) + 1;
        num2 = Math.floor(Math.random() * 9) + 1;
        answer = num1 * num2;
        return { num1, num2, operator: '×', answer, type };
      case 'division':
        num2 = Math.floor(Math.random() * 9) + 1;
        answer = Math.floor(Math.random() * 9) + 1;
        num1 = num2 * answer;
        return { num1, num2, operator: '÷', answer, type };
      default:
        return generateQuestion();
    }
  };

  const startNewQuestion = () => {
    const question = generateQuestion();
    setCurrentQuestion(question);
    setUserAnswer('');
    setStartTime(Date.now());
    setFeedback(null);
  };

  const calculateHitType = (responseTime) => {
    const limits = {
      standard: { hr: 2000, triple: 4000, double: 6000, single: 8000 },
      slow: { hr: 3000, triple: 6000, double: 9000, single: 12000 },
      fast: { hr: 1500, triple: 3000, double: 4500, single: 6000 }
    }[settings.timeLimit];
    
    if (responseTime < limits.hr) return 'homerun';
    if (responseTime < limits.triple) return 'triple';
    if (responseTime < limits.double) return 'double';
    if (responseTime < limits.single) return 'single';
    return 'out';
  };

  const processHit = (hitType) => {
    let runsScored = 0;
    const newRunners = { ...runners };
    
    switch(hitType) {
      case 'homerun':
        runsScored = 1 + (runners.first ? 1 : 0) + (runners.second ? 1 : 0) + (runners.third ? 1 : 0);
        newRunners.first = false;
        newRunners.second = false;
        newRunners.third = false;
        break;
      case 'triple':
        runsScored = (runners.first ? 1 : 0) + (runners.second ? 1 : 0) + (runners.third ? 1 : 0);
        newRunners.first = false;
        newRunners.second = false;
        newRunners.third = true;
        break;
      case 'double':
        runsScored = (runners.second ? 1 : 0) + (runners.third ? 1 : 0);
        newRunners.first = false;
        newRunners.second = true;
        newRunners.third = runners.first;
        break;
      case 'single':
        runsScored = runners.third ? 1 : 0;
        newRunners.first = true;
        newRunners.second = runners.first;
        newRunners.third = runners.second;
        break;
    }
    
    setRunners(newRunners);
    setPlayerScore(prev => prev + runsScored);
    return runsScored;
  };

  const submitAnswer = () => {
    if (!userAnswer || !currentQuestion) return;
    
    const responseTime = Date.now() - startTime;
    const isCorrect = parseInt(userAnswer) === currentQuestion.answer;
    
    setBatAnimation(true);
    setTimeout(() => setBatAnimation(false), 400);
    
    if (isCorrect) {
      const hit = calculateHitType(responseTime);
      setHitType(hit);
      
      setTimeout(() => {
        setBallAnimation(true);
        const distance = hit === 'homerun' ? 300 : hit === 'triple' ? 220 : hit === 'double' ? 150 : 80;
        setBallPosition({ x: distance * 0.7, y: -distance * 0.7 });
      }, 200);
      
      setTimeout(() => setBallAnimation(false), 1500);
      
      if (hit === 'out') {
        setStrikes(prev => {
          const newStrikes = prev + 1;
          if (newStrikes >= 3) {
            handleOut();
            return 0;
          }
          return newStrikes;
        });
        setFeedback({ type: 'slow', message: 'おそい！' });
      } else {
        const runs = processHit(hit);
        setStrikes(0);
        const messages = {
          homerun: 'ホームラン！！',
          triple: 'さんるいだ！',
          double: 'にるいだ！',
          single: 'ヒット！'
        };
        setFeedback({ type: 'correct', message: messages[hit], runs });
      }
      
      setQuestionHistory(prev => [...prev, { ...currentQuestion, correct: true, time: responseTime, hit }]);
    } else {
      setStrikes(prev => {
        const newStrikes = prev + 1;
        if (newStrikes >= 3) {
          handleOut();
          return 0;
        }
        return newStrikes;
      });
      setFeedback({ type: 'incorrect', message: 'ざんねん！' });
      setQuestionHistory(prev => [...prev, { ...currentQuestion, correct: false, time: responseTime }]);
    }
    
    setTimeout(() => {
      setHitType(null);
      setBallPosition({ x: 0, y: 0 });
      startNewQuestion();
    }, 2500);
  };

  const handleOut = () => {
    const newOuts = outs + 1;
    setOuts(newOuts);
    setRunners({ first: false, second: false, third: false });
    
    if (newOuts >= 3) {
      changeInning();
    }
  };

  const changeInning = () => {
    if (isTopInning) {
      const oppRuns = Math.floor(Math.random() * 3);
      setOpponentScore(prev => prev + oppRuns);
      setIsTopInning(false);
    } else {
      if (inning >= 3) {
        endGame();
        return;
      }
      setInning(prev => prev + 1);
      setIsTopInning(true);
    }
    
    setOuts(0);
    setStrikes(0);
    setRunners({ first: false, second: false, third: false });
    startNewQuestion();
  };

  const endGame = () => {
    setGameState('result');
  };

  const startGame = () => {
    setGameState('playing');
    setInning(1);
    setIsTopInning(true);
    setOuts(0);
    setStrikes(0);
    setPlayerScore(0);
    setOpponentScore(0);
    setRunners({ first: false, second: false, third: false });
    setQuestionHistory([]);
    startNewQuestion();
  };

  const handleNumberClick = (num) => {
    if (userAnswer.length < 4) {
      setUserAnswer(prev => prev + num);
    }
  };

  const handleDelete = () => {
    setUserAnswer(prev => prev.slice(0, -1));
  };

  if (gameState === 'title') {
    return (
      <div className="w-full h-screen bg-gradient-to-b from-blue-400 to-blue-600 flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-5xl sm:text-6xl font-bold text-white mb-4" style={{ textShadow: '4px 4px 0px rgba(0,0,0,0.3)' }}>
            ⚾ けいさんやきゅう ⚾
          </h1>
          <p className="text-xl sm:text-2xl text-white mb-8">といて うって ホームラン！</p>
          <button
            onClick={() => setGameState('profileSelect')}
            className="bg-yellow-400 hover:bg-yellow-500 text-blue-900 font-bold text-2xl sm:text-3xl px-8 sm:px-12 py-4 sm:py-6 rounded-full shadow-lg active:scale-95 transition"
          >
            スタート
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'profileSelect') {
    return (
      <div className="w-full h-screen bg-gradient-to-b from-green-400 to-green-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl max-w-md w-full">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6 text-green-800">だれが あそぶ？</h2>
          <div className="space-y-4">
            {profiles.map(profile => (
              <button
                key={profile.id}
                onClick={() => {
                  setCurrentProfile(profile);
                  setGameState('modeSelect');
                }}
                className="w-full bg-green-500 hover:bg-green-600 active:bg-green-700 text-white font-bold text-xl sm:text-2xl py-4 rounded-xl shadow-lg active:scale-95 transition flex items-center justify-center gap-2"
              >
                <User size={28} />
                {profile.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'modeSelect') {
    return (
      <div className="w-full h-screen bg-gradient-to-b from-orange-400 to-orange-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl max-w-md w-full">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6 text-orange-800">モードを えらぼう</h2>
          <div className="space-y-4">
            <button
              onClick={startGame}
              className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold text-xl sm:text-2xl py-6 rounded-xl shadow-lg active:scale-95 transition flex items-center justify-center gap-3"
            >
              <Play size={28} />
              しあいモード（3かい）
            </button>
            <button
              onClick={() => setGameState('settings')}
              className="w-full bg-gray-500 hover:bg-gray-600 active:bg-gray-700 text-white font-bold text-lg sm:text-xl py-4 rounded-xl shadow-lg active:scale-95 transition flex items-center justify-center gap-2"
            >
              <Settings size={24} />
              せってい
            </button>
            <button
              onClick={() => setGameState('title')}
              className="w-full bg-gray-300 hover:bg-gray-400 active:bg-gray-500 text-gray-800 font-bold text-lg py-3 rounded-xl active:scale-95 transition"
            >
              もどる
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'settings') {
    return (
      <div className="w-full h-screen bg-gradient-to-b from-purple-400 to-purple-600 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl max-w-2xl w-full my-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-6 text-purple-800">もんだいの せってい</h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-lg sm:text-xl font-bold mb-3">けいさんの しゅるい</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'addition', label: 'たしざん (+)' },
                  { key: 'subtraction', label: 'ひきざん (-)' },
                  { key: 'multiplication', label: 'かけざん (×)' },
                  { key: 'division', label: 'わりざん (÷)' }
                ].map(item => (
                  <button
                    key={item.key}
                    onClick={() => setSettings(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                    className={`py-3 px-4 rounded-xl font-bold text-base sm:text-lg transition active:scale-95 ${
                      settings[item.key]
                        ? 'bg-purple-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg sm:text-xl font-bold mb-3">けたすう</h3>
              <div className="flex gap-3">
                {[1, 2, 3].map(d => (
                  <button
                    key={d}
                    onClick={() => setSettings(prev => ({ ...prev, digits: d }))}
                    className={`flex-1 py-3 rounded-xl font-bold text-base sm:text-lg transition active:scale-95 ${
                      settings.digits === d
                        ? 'bg-purple-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {d}けた
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg sm:text-xl font-bold mb-3">せいげんじかん</h3>
              <div className="flex gap-3">
                {[
                  { key: 'slow', label: 'ゆっくり' },
                  { key: 'standard', label: 'ふつう' },
                  { key: 'fast', label: 'はやい' }
                ].map(item => (
                  <button
                    key={item.key}
                    onClick={() => setSettings(prev => ({ ...prev, timeLimit: item.key }))}
                    className={`flex-1 py-3 rounded-xl font-bold text-base sm:text-lg transition active:scale-95 ${
                      settings.timeLimit === item.key
                        ? 'bg-purple-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setGameState('modeSelect')}
              className="w-full bg-purple-500 hover:bg-purple-600 active:bg-purple-700 text-white font-bold text-lg sm:text-xl py-4 rounded-xl shadow-lg active:scale-95 transition"
            >
              もどる
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'result') {
    const totalQuestions = questionHistory.length;
    const correctAnswers = questionHistory.filter(q => q.correct).length;
    const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    const avgTime = totalQuestions > 0 
      ? Math.round(questionHistory.reduce((sum, q) => sum + q.time, 0) / totalQuestions / 1000 * 10) / 10
      : 0;
    const didWin = playerScore > opponentScore;

    return (
      <div className="w-full h-screen bg-gradient-to-b from-yellow-400 to-yellow-600 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl max-w-2xl w-full my-4">
          <div className="text-center mb-6">
            {didWin ? (
              <>
                <h2 className="text-4xl sm:text-5xl font-bold text-yellow-600 mb-2">🏆 かち！ 🏆</h2>
                <p className="text-xl sm:text-2xl">おめでとう！</p>
              </>
            ) : playerScore === opponentScore ? (
              <>
                <h2 className="text-3xl sm:text-4xl font-bold text-gray-600 mb-2">ひきわけ</h2>
                <p className="text-lg sm:text-xl">よくがんばった！</p>
              </>
            ) : (
              <>
                <h2 className="text-3xl sm:text-4xl font-bold text-blue-600 mb-2">まけ</h2>
                <p className="text-lg sm:text-xl">つぎは かてるよ！</p>
              </>
            )}
          </div>

          <div className="bg-gradient-to-r from-blue-100 to-green-100 rounded-2xl p-6 mb-6">
            <div className="flex justify-center gap-8 mb-4">
              <div className="text-center">
                <p className="text-base sm:text-lg font-bold text-gray-600">あなた</p>
                <p className="text-4xl sm:text-5xl font-bold text-blue-600">{playerScore}</p>
              </div>
              <div className="text-3xl sm:text-4xl font-bold flex items-center">-</div>
              <div className="text-center">
                <p className="text-base sm:text-lg font-bold text-gray-600">あいて</p>
                <p className="text-4xl sm:text-5xl font-bold text-red-600">{opponentScore}</p>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-2xl p-6 mb-6 space-y-3">
            <h3 className="text-xl sm:text-2xl font-bold text-center mb-4">せいせき</h3>
            <div className="flex justify-between items-center">
              <span className="text-base sm:text-lg">もんだいすう</span>
              <span className="text-xl sm:text-2xl font-bold text-blue-600">{totalQuestions}もん</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-base sm:text-lg">せいかいりつ</span>
              <span className="text-xl sm:text-2xl font-bold text-green-600">{accuracy}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-base sm:text-lg">へいきんじかん</span>
              <span className="text-xl sm:text-2xl font-bold text-orange-600">{avgTime}びょう</span>
            </div>
          </div>

          {accuracy >= 80 && (
            <div className="bg-yellow-100 border-4 border-yellow-400 rounded-2xl p-4 mb-6 text-center">
              <Award className="w-10 h-10 sm:w-12 sm:h-12 text-yellow-600 mx-auto mb-2" />
              <p className="text-lg sm:text-xl font-bold text-yellow-800">
                {accuracy >= 95 ? 'パーフェクト！' : 'すごい！'}
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={startGame}
              className="flex-1 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white font-bold text-lg sm:text-xl py-4 rounded-xl shadow-lg active:scale-95 transition"
            >
              もういちど
            </button>
            <button
              onClick={() => setGameState('modeSelect')}
              className="flex-1 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white font-bold text-lg sm:text-xl py-4 rounded-xl shadow-lg active:scale-95 transition"
            >
              モードせんたく
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Playing screen - MOBILE OPTIMIZED - FITS IN ONE SCREEN
  return (
    <div className="w-full h-screen bg-gradient-to-b from-green-300 to-green-500 flex flex-col overflow-hidden">
      {/* Score board - COMPACT */}
      <div className="bg-blue-900 text-white p-2 shadow-lg flex-shrink-0">
        <div className="flex justify-between items-center text-xs sm:text-base px-2">
          <div className="flex gap-2 sm:gap-4 font-bold">
            <div>
              <span className="text-yellow-300 text-xs sm:text-base">あなた：</span>
              <span className="text-xl sm:text-2xl ml-1">{playerScore}</span>
            </div>
            <div>
              <span className="text-red-300 text-xs sm:text-base">あいて：</span>
              <span className="text-xl sm:text-2xl ml-1">{opponentScore}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-base sm:text-xl font-bold">{inning}かい {isTopInning ? 'おもて' : 'うら'}</div>
            <div className="text-xs sm:text-sm">
              <span className="text-red-400">{outs}アウト</span>
              <span className="ml-2">{strikes}ストライク</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main game area - FITS IN ONE SCREEN */}
      <div className="flex-1 flex flex-col p-2 sm:p-3 overflow-hidden min-h-0">
        
        {/* Baseball field animation - COMPACT */}
        <div className="relative w-full h-32 sm:h-40 flex-shrink-0 mb-2">
          <div className="absolute inset-0 bg-gradient-to-b from-green-600 to-green-700 rounded-xl sm:rounded-2xl overflow-hidden border-2 sm:border-4 border-green-800">
            <div className="absolute top-0 left-0 right-0 h-12 sm:h-16 bg-gradient-to-b from-blue-400 to-blue-300" />
            <div className="absolute bottom-0 left-0 right-0 h-16 sm:h-20 bg-gradient-to-t from-yellow-800 to-yellow-700" />
            
            {/* Pitcher */}
            <div className="absolute bottom-12 sm:bottom-16 left-1/2 -translate-x-1/2 z-10">
              <div className="w-10 sm:w-12 h-12 sm:h-14 bg-red-500 rounded-full relative shadow-lg">
                <div className="absolute -top-5 sm:-top-6 left-1/2 -translate-x-1/2 w-8 sm:w-10 h-8 sm:h-10 bg-yellow-200 rounded-full border-2 border-gray-800">
                  <div className="absolute top-2 left-1.5 sm:left-2 w-1 sm:w-1.5 h-1 sm:h-1.5 bg-black rounded-full" />
                  <div className="absolute top-2 right-1.5 sm:right-2 w-1 sm:w-1.5 h-1 sm:h-1.5 bg-black rounded-full" />
                  <div className="absolute bottom-1 sm:bottom-1.5 left-1/2 -translate-x-1/2 w-3 sm:w-4 h-1.5 sm:h-2 border-b-2 border-black rounded-full" />
                </div>
                <div className="absolute -top-7 sm:-top-8 left-1/2 -translate-x-1/2 w-7 sm:w-8 h-3 sm:h-4 bg-red-600 rounded-t-full border-2 border-gray-800" />
              </div>
            </div>
            
            {/* Batter with bat */}
            <div className={`absolute bottom-5 sm:bottom-6 right-10 sm:right-12 z-20 transition-all duration-300 ${
              batAnimation ? 'rotate-12 scale-110' : ''
            }`}>
              <div className="w-12 sm:w-14 h-14 sm:h-16 bg-blue-500 rounded-full relative shadow-xl">
                <div className="absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 w-9 sm:w-11 h-9 sm:h-11 bg-yellow-200 rounded-full border-2 border-gray-800">
                  <div className="absolute top-2 sm:top-2.5 left-1.5 sm:left-2 w-1.5 sm:w-2 h-2 sm:h-2.5 bg-black rounded-full" />
                  <div className="absolute top-2 sm:top-2.5 right-1.5 sm:right-2 w-1.5 sm:w-2 h-2 sm:h-2.5 bg-black rounded-full" />
                  <div className="absolute bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2 w-2.5 sm:w-3 h-1 sm:h-1.5 bg-black rounded-full" />
                </div>
                <div className="absolute -top-8 sm:-top-9 left-1/2 -translate-x-1/2 w-8 sm:w-9 h-4 sm:h-5 bg-blue-600 rounded-t-full border-2 border-gray-800" />
                
                {/* Bat */}
                <div className={`absolute -right-8 sm:-right-10 top-2.5 sm:top-3 w-12 sm:w-14 h-2 sm:h-2.5 bg-gradient-to-r from-yellow-700 to-yellow-600 rounded-full border-2 border-gray-800 origin-left transition-all duration-300 shadow-lg ${
                  batAnimation ? 'rotate-[-110deg]' : 'rotate-45'
                }`}>
                  <div className="absolute right-0 w-4 sm:w-5 h-2 sm:h-2.5 bg-gray-800 rounded-r-full" />
                </div>
                
                {batAnimation && (
                  <div className="absolute -right-10 sm:-right-12 -top-1 sm:-top-2 text-2xl sm:text-3xl animate-ping">💥</div>
                )}
              </div>
            </div>
            
            {/* Flying ball */}
            {ballAnimation && (
              <div 
                className="absolute bottom-8 sm:bottom-10 right-14 sm:right-16 transition-all duration-1200 ease-out z-30"
                style={{
                  transform: `translate(${ballPosition.x}px, ${ballPosition.y}px) scale(${hitType === 'homerun' ? 1.8 : 1.3})`,
                }}
              >
                <div className="w-5 sm:w-6 h-5 sm:h-6 bg-white rounded-full border-2 border-gray-700 relative animate-spin shadow-lg">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-3 sm:w-4 h-0.5 sm:h-1 border-t-2 border-red-500 rounded-full" />
                  </div>
                </div>
                {hitType === 'homerun' && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-xl sm:text-2xl animate-ping">✨</div>
                  </div>
                )}
              </div>
            )}
            
            {/* Hit effect text */}
            {hitType && (
              <div className="absolute top-1 sm:top-2 left-1/2 -translate-x-1/2 animate-bounce z-40">
                <div className={`text-lg sm:text-2xl font-bold ${
                  hitType === 'homerun' ? 'text-yellow-300' :
                  hitType === 'triple' ? 'text-purple-300' :
                  hitType === 'double' ? 'text-blue-300' :
                  'text-green-300'
                }`} style={{ 
                  textShadow: '2px 2px 0px rgba(0,0,0,0.7)',
                  WebkitTextStroke: '1px black'
                }}>
                  {hitType === 'homerun' ? '🎆HR🎆' :
                   hitType === 'triple' ? '⭐3塁⭐' :
                   hitType === 'double' ? '💫2塁💫' :
                   '✨安打✨'}
                </div>
              </div>
            )}
            
            {feedback?.type === 'incorrect' && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse z-40">
                <div className="text-2xl sm:text-3xl font-bold text-red-500" style={{ 
                  textShadow: '2px 2px 0px rgba(0,0,0,0.7)',
                  WebkitTextStroke: '1.5px white'
                }}>
                  ストライク！
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bases - COMPACT */}
        <div className="relative w-24 sm:w-32 h-24 sm:h-32 mx-auto flex-shrink-0 mb-2">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-20 sm:w-28 h-20 sm:h-28">
              <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-5 sm:w-7 h-5 sm:h-7 rotate-45 transition-all ${
                runners.second ? 'bg-yellow-400 shadow-lg shadow-yellow-400/50' : 'bg-white'
              } border-2 sm:border-3 border-gray-700`} />
              <div className={`absolute top-1/2 left-0 -translate-y-1/2 w-5 sm:w-7 h-5 sm:h-7 rotate-45 transition-all ${
                runners.third ? 'bg-yellow-400 shadow-lg shadow-yellow-400/50' : 'bg-white'
              } border-2 sm:border-3 border-gray-700`} />
              <div className={`absolute top-1/2 right-0 -translate-y-1/2 w-5 sm:w-7 h-5 sm:h-7 rotate-45 transition-all ${
                runners.first ? 'bg-yellow-400 shadow-lg shadow-yellow-400/50' : 'bg-white'
              } border-2 sm:border-3 border-gray-700`} />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 sm:w-7 h-5 sm:h-7 bg-white border-2 sm:border-3 border-gray-700" style={{ clipPath: 'polygon(50% 0%, 100% 35%, 100% 100%, 0% 100%, 0% 35%)' }} />
            </div>
          </div>
        </div>

        {/* Question area - COMPACT */}
        {currentQuestion && (
          <div className="bg-white rounded-xl sm:rounded-2xl p-2 sm:p-3 shadow-xl flex-1 min-h-0 flex flex-col">
            <div className="text-center mb-2">
              <div className="text-3xl sm:text-4xl font-bold text-gray-800 mb-1 sm:mb-2">
                {currentQuestion.num1} {currentQuestion.operator} {currentQuestion.num2} = ?
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-blue-600 border-2 sm:border-3 border-blue-600 rounded-lg sm:rounded-xl py-1.5 sm:py-2 bg-blue-50">
                {userAnswer || '　'}
              </div>
            </div>

            {feedback && (
              <div className={`text-center text-lg sm:text-xl font-bold mb-1 sm:mb-2 ${
                feedback.type === 'correct' ? 'text-green-600' :
                feedback.type === 'incorrect' ? 'text-red-600' :
                'text-orange-600'
              }`}>
                {feedback.message}
                {feedback.runs > 0 && ` +${feedback.runs}てん！`}
              </div>
            )}

            {/* Number pad - COMPACT */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 flex-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                <button
                  key={num}
                  onClick={() => handleNumberClick(num.toString())}
                  className="bg-blue-500 active:bg-blue-700 text-white font-bold text-xl sm:text-2xl rounded-lg shadow-md active:scale-95 transition min-h-[3rem] sm:min-h-[3.5rem]"
                >
                  {num}
                </button>
              ))}
              <button
                onClick={handleDelete}
                className="bg-red-500 active:bg-red-700 text-white font-bold text-base sm:text-lg rounded-lg shadow-md active:scale-95 transition min-h-[3rem] sm:min-h-[3.5rem]"
              >
                けす
              </button>
              <button
                onClick={() => handleNumberClick('0')}
                className="bg-blue-500 active:bg-blue-700 text-white font-bold text-xl sm:text-2xl rounded-lg shadow-md active:scale-95 transition min-h-[3rem] sm:min-h-[3.5rem]"
              >
                0
              </button>
              <button
                onClick={submitAnswer}
                disabled={!userAnswer}
                className={`${
                  userAnswer 
                    ? 'bg-green-500 active:bg-green-700' 
                    : 'bg-gray-300 cursor-not-allowed'
                } text-white font-bold text-base sm:text-lg rounded-lg shadow-md active:scale-95 transition min-h-[3rem] sm:min-h-[3.5rem]`}
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BaseballMathGame;