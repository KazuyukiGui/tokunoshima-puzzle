-- みんなの記録。保存するのは合計だけで、1回ごとの記録は残さない（説明は README.md）

-- コースごとに集まった記録の数
CREATE TABLE IF NOT EXISTS clears (
  course TEXT PRIMARY KEY,
  n INTEGER NOT NULL CHECK (n > 0)
) WITHOUT ROWID;

-- くらべる時間（秒）の段ごとの数
CREATE TABLE IF NOT EXISTS times (
  course TEXT NOT NULL,
  sec INTEGER NOT NULL,
  n INTEGER NOT NULL CHECK (n > 0),
  PRIMARY KEY (course, sec)
) WITHOUT ROWID;

-- その場所をまちがえた記録の数（1回の記録につき1まで）
CREATE TABLE IF NOT EXISTS misses (
  course TEXT NOT NULL,
  place TEXT NOT NULL,
  n INTEGER NOT NULL CHECK (n > 0),
  PRIMARY KEY (course, place)
) WITHOUT ROWID;

-- 今日使った点数。いつも1行だけ（日付が進むと数え直す）
CREATE TABLE IF NOT EXISTS quota (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  used INTEGER NOT NULL
);
