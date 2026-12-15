package com.ahmed.yawmi.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

@Dao
interface DayDao {
    @Query("SELECT * FROM days WHERE key = :k")
    fun flow(k: String): Flow<DayEntity?>

    @Query("SELECT * FROM days WHERE key = :k")
    suspend fun get(k: String): DayEntity?

    @Query("SELECT key FROM days")
    suspend fun allKeys(): List<String>

    @Query("SELECT * FROM days WHERE key BETWEEN :from AND :to ORDER BY key")
    fun range(from: String, to: String): Flow<List<DayEntity>>

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun ensure(e: DayEntity)

    @Query("UPDATE days SET cash = :cash, updatedAt = :ts WHERE key = :k")
    suspend fun setCash(k: String, cash: Double?, ts: Long)

    @Query("UPDATE days SET rvE = :e, rvM = :m, rvF = :f, updatedAt = :ts WHERE key = :k")
    suspend fun setRv(k: String, e: Int?, m: Int?, f: Int?, ts: Long)
}

@Dao
interface TaskDao {
    @Query("SELECT * FROM tasks WHERE dayKey = :k ORDER BY pos, text")
    fun flow(k: String): Flow<List<TaskEntity>>

    @Query("SELECT COUNT(*) FROM tasks WHERE dayKey = :k")
    suspend fun count(k: String): Int

    @Query("SELECT * FROM tasks WHERE dayKey BETWEEN :from AND :to")
    fun range(from: String, to: String): Flow<List<TaskEntity>>

    @Query("SELECT * FROM tasks WHERE dayKey = :k")
    suspend fun list(k: String): List<TaskEntity>

    @Query("DELETE FROM tasks WHERE dayKey = :k")
    suspend fun clear(k: String)

    @Query("SELECT * FROM tasks WHERE text LIKE '%' || :q || '%' ORDER BY dayKey DESC LIMIT 100")
    suspend fun search(q: String): List<TaskEntity>

    @Query("SELECT * FROM tasks WHERE dayKey BETWEEN :from AND :to AND done = 0")
    suspend fun pending(from: String, to: String): List<TaskEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(t: TaskEntity)

    @Query("UPDATE tasks SET done = :done WHERE id = :id")
    suspend fun setDone(id: String, done: Boolean)

    @Query("DELETE FROM tasks WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface PrayerDao {
    @Query("SELECT * FROM prayers WHERE dayKey = :k")
    fun flow(k: String): Flow<List<PrayerEntity>>

    @Query("SELECT * FROM prayers WHERE dayKey BETWEEN :from AND :to")
    fun range(from: String, to: String): Flow<List<PrayerEntity>>

    @Query("SELECT * FROM prayers WHERE dayKey = :k")
    suspend fun list(k: String): List<PrayerEntity>

    @Query("SELECT * FROM prayers WHERE dayKey = :k AND name = :n")
    suspend fun get(k: String, n: String): PrayerEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(e: PrayerEntity)

    @Transaction
    suspend fun toggle(k: String, n: String) {
        val cur = get(k, n)
        upsert(PrayerEntity(k, n, !(cur?.done ?: false)))
    }
}

@Dao
interface WirdDao {
    @Query("SELECT * FROM wird WHERE dayKey = :k")
    fun flow(k: String): Flow<List<WirdEntity>>

    @Query("SELECT * FROM wird WHERE dayKey = :k")
    suspend fun list(k: String): List<WirdEntity>

    @Query("SELECT * FROM wird WHERE dayKey BETWEEN :from AND :to")
    fun range(from: String, to: String): Flow<List<WirdEntity>>

    @Query("SELECT * FROM wird WHERE dayKey = :k AND item = :i")
    suspend fun get(k: String, i: String): WirdEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(e: WirdEntity)

    @Transaction
    suspend fun toggle(k: String, i: String) {
        val cur = get(k, i)
        upsert(WirdEntity(k, i, !(cur?.done ?: false)))
    }
}

@Dao
interface ExpenseDao {
    @Query("SELECT * FROM expenses WHERE dayKey = :k ORDER BY at")
    fun flow(k: String): Flow<List<ExpenseEntity>>

    @Query("SELECT * FROM expenses WHERE dayKey BETWEEN :from AND :to")
    fun range(from: String, to: String): Flow<List<ExpenseEntity>>

    @Query("SELECT * FROM expenses WHERE dayKey = :k")
    suspend fun list(k: String): List<ExpenseEntity>

    @Query("DELETE FROM expenses WHERE dayKey = :k")
    suspend fun clear(k: String)

    @Query("SELECT * FROM expenses WHERE note LIKE '%' || :q || '%' ORDER BY dayKey DESC LIMIT 100")
    suspend fun search(q: String): List<ExpenseEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(e: ExpenseEntity)

    @Query("DELETE FROM expenses WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface HabitDao {
    @Query("SELECT * FROM habits ORDER BY createdAt")
    fun flow(): Flow<List<HabitEntity>>

    @Query("SELECT * FROM habits ORDER BY createdAt")
    suspend fun list(): List<HabitEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(h: HabitEntity)

    @Query("DELETE FROM habits WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface HabitLogDao {
    @Query("SELECT * FROM habit_logs WHERE dayKey = :k")
    fun flow(k: String): Flow<List<HabitLogEntity>>

    @Query("SELECT * FROM habit_logs WHERE dayKey = :k")
    suspend fun list(k: String): List<HabitLogEntity>

    @Query("SELECT * FROM habit_logs")
    fun all(): Flow<List<HabitLogEntity>>

    @Query("SELECT * FROM habit_logs WHERE habitId = :h AND dayKey = :k")
    suspend fun get(h: String, k: String): HabitLogEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(e: HabitLogEntity)

    @Query("DELETE FROM habit_logs WHERE habitId = :h AND dayKey = :k")
    suspend fun delete(h: String, k: String)

    @Transaction
    suspend fun toggle(h: String, k: String) {
        if (get(h, k) != null) delete(h, k) else insert(HabitLogEntity(h, k))
    }
}

@Dao
interface TripDao {
    @Query("SELECT * FROM trips WHERE dayKey = :k ORDER BY startAt")
    fun flow(k: String): Flow<List<TripEntity>>

    @Query("SELECT * FROM trips WHERE dayKey = :k")
    suspend fun list(k: String): List<TripEntity>

    @Query("DELETE FROM trips WHERE dayKey = :k")
    suspend fun clear(k: String)

    @Query("SELECT * FROM trips WHERE dayKey BETWEEN :from AND :to ORDER BY dayKey, startAt")
    fun range(from: String, to: String): Flow<List<TripEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(t: TripEntity)

    @Query("DELETE FROM trips WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface NoteDao {
    @Query("SELECT * FROM notes WHERE dayKey = :k ORDER BY at")
    fun flow(k: String): Flow<List<NoteEntity>>

    @Query("SELECT * FROM notes WHERE dayKey = :k")
    suspend fun list(k: String): List<NoteEntity>

    @Query("DELETE FROM notes WHERE dayKey = :k")
    suspend fun clear(k: String)

    @Query("SELECT * FROM notes WHERE text LIKE '%' || :q || '%' ORDER BY dayKey DESC LIMIT 100")
    suspend fun search(q: String): List<NoteEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(n: NoteEntity)

    @Query("DELETE FROM notes WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface GoalDao {
    @Query("SELECT * FROM goals ORDER BY start")
    fun flow(): Flow<List<GoalEntity>>

    @Query("SELECT * FROM goals ORDER BY start")
    suspend fun list(): List<GoalEntity>

    @Query("SELECT * FROM goals WHERE text LIKE '%' || :q || '%' ORDER BY start DESC LIMIT 100")
    suspend fun search(q: String): List<GoalEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(g: GoalEntity)

    @Query("UPDATE goals SET doneAt = :at WHERE id = :id")
    suspend fun setDone(id: String, at: String?)

    @Query("DELETE FROM goals WHERE id = :id")
    suspend fun delete(id: String)

    @Query("SELECT * FROM goals WHERE id = :id")
    suspend fun get(id: String): GoalEntity?
}

@Dao
interface ApptDao {
    @Query("DELETE FROM appts WHERE src = :src")
    suspend fun deleteBySrc(src: String)

    @Query("SELECT * FROM appts WHERE dayKey = :k ORDER BY startTime")
    fun flow(k: String): Flow<List<ApptEntity>>

    @Query("SELECT * FROM appts WHERE dayKey = :k")
    suspend fun list(k: String): List<ApptEntity>

    @Query("DELETE FROM appts WHERE dayKey = :k")
    suspend fun clear(k: String)

    @Query("SELECT * FROM appts WHERE dayKey >= :from ORDER BY dayKey, startTime")
    suspend fun upcoming(from: String): List<ApptEntity>

    @Query("SELECT * FROM appts WHERE title LIKE '%' || :q || '%' ORDER BY dayKey DESC LIMIT 100")
    suspend fun search(q: String): List<ApptEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(a: ApptEntity)

    @Query("DELETE FROM appts WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface CampDao {
    @Query("SELECT * FROM camp WHERE id = 1")
    fun flow(): Flow<CampEntity?>

    @Query("SELECT * FROM camp WHERE id = 1")
    suspend fun get(): CampEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(c: CampEntity)

    @Query("DELETE FROM camp")
    suspend fun clear()
}

@Dao
interface CampLogDao {
    @Query("SELECT * FROM camp_logs WHERE dayKey = :k")
    fun flow(k: String): Flow<List<CampLogEntity>>

    @Query("SELECT * FROM camp_logs WHERE dayKey = :k")
    suspend fun list(k: String): List<CampLogEntity>

    @Query("SELECT * FROM camp_logs")
    fun all(): Flow<List<CampLogEntity>>

    @Query("SELECT * FROM camp_logs WHERE dayKey = :k AND goalId = :g")
    suspend fun get(k: String, g: String): CampLogEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(e: CampLogEntity)

    @Query("DELETE FROM camp_logs WHERE dayKey = :k AND goalId = :g")
    suspend fun delete(k: String, g: String)

    @Transaction
    suspend fun toggle(k: String, g: String) {
        if (get(k, g) != null) delete(k, g) else insert(CampLogEntity(k, g))
    }
}

@Dao
interface SettingsDao {
    @Query("SELECT * FROM settings WHERE id = 1")
    fun flow(): Flow<SettingsEntity?>

    @Query("SELECT * FROM settings WHERE id = 1")
    suspend fun get(): SettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(s: SettingsEntity)
}

@Dao
interface MomentDao {
    @Query("SELECT * FROM moments ORDER BY dayKey DESC, at DESC")
    fun all(): Flow<List<MomentEntity>>

    @Query("SELECT * FROM moments WHERE dayKey = :k ORDER BY at DESC")
    fun flow(k: String): Flow<List<MomentEntity>>

    @Query("SELECT * FROM moments WHERE dayKey BETWEEN :from AND :to ORDER BY dayKey, at")
    fun range(from: String, to: String): Flow<List<MomentEntity>>

    @Query("SELECT * FROM moments WHERE note LIKE '%' || :q || '%' ORDER BY dayKey DESC LIMIT 60")
    suspend fun search(q: String): List<MomentEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(m: MomentEntity)

    @Query("DELETE FROM moments WHERE id = :id")
    suspend fun delete(id: String)
}

@Dao
interface CampRunDao {
    @Query("SELECT * FROM camp_runs ORDER BY savedAt")
    fun flow(): Flow<List<CampRunEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(r: CampRunEntity)

    @Query("DELETE FROM camp_runs WHERE id = :id")
    suspend fun delete(id: String)
}
