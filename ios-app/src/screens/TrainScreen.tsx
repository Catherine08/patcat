import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { CatCatApi } from '../services/api';
import { Colors, Radii, Spacing } from '../theme/tokens';
import {
  CatProfile,
  CheckinItem,
  CoachFeedback,
  MediaPayload,
  MethodologyCard,
} from '../types/api';
import { promptPickMedia } from '../utils/mediaPicker';

const CLICKER_SOUND = require('../../assets/clicker.wav');

const COACH_PRESETS = [
  { label: '⏱ 掏零食慢了，猫站起来了', text: '刚刚练坐下，小猫坐下后我低头找冻干花了3秒，递给它时它已经站起来了，还会扑手。' },
  { label: '😾 练一半飞机耳走开', text: '练了快5分钟，小猫有点飞机耳开始甩尾巴走开了。' },
  { label: '🐟 闻了冻干就走', text: '小猫闻了一下冻干就走，完全不爱吃没兴趣。' },
];

interface TrainScreenProps {
  cat: CatProfile;
  card: MethodologyCard;
  checkins: CheckinItem[];
  onCheckinsChange: (items: CheckinItem[]) => void;
  onTimelineDirty: () => void;
}

export const TrainScreen: React.FC<TrainScreenProps> = ({
  cat,
  card,
  checkins,
  onCheckinsChange,
  onTimelineDirty,
}) => {
  const player = useAudioPlayer(CLICKER_SOUND);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const totalSec = Math.min(3, card.session_minutes) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSec);
  const [running, setRunning] = useState(false);

  const [coachDay, setCoachDay] = useState(2);
  const [coachText, setCoachText] = useState('');
  const [coachMedia, setCoachMedia] = useState<MediaPayload | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);

  useEffect(() => {
    setSecondsLeft(totalSec);
    setRunning(false);
  }, [totalSec]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const handleClickerTap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // Haptics still fires smoothly even if device is muted
    }
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.9, duration: 60, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  };

  const doneSet = new Set(checkins.filter((c) => c.status === 'done').map((c) => c.day_number));
  const doneCount = doneSet.size;
  const pct = Math.round((doneCount / Math.max(card.steps.length, 1)) * 100);

  const toggleStep = async (stepNo: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const nextStatus = doneSet.has(stepNo) ? 'pending' : 'done';
    try {
      const updated = await CatCatApi.saveCheckin({
        cat_id: cat.cat_id,
        card_id: card.card_id,
        day_number: stepNo,
        status: nextStatus,
      });
      onCheckinsChange(updated);
      onTimelineDirty();
    } catch {
      // Ignore transient offline error
    }
  };

  const submitCoach = async () => {
    const clean = coachText.trim() || (coachMedia ? '帮我看看这段练习视频里手势和奖励时机对不对' : '');
    if (!clean) return;
    setCoachLoading(true);
    try {
      const res = await CatCatApi.coachReview({
        cat_id: cat.cat_id,
        card_id: card.card_id,
        day_number: coachDay,
        observation_text: clean,
        media: coachMedia,
      });
      setFeedback(res);
      onTimelineDirty();
    } finally {
      setCoachLoading(false);
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const circumference = 2 * Math.PI * 42;
  const dashOffset = circumference * (1 - secondsLeft / Math.max(totalSec, 1));

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Tactile Clicker + 3-Min Countdown Ring Studio */}
      <View style={styles.studioCard}>
        <View style={styles.studioHalf}>
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              style={styles.pawClicker}
              activeOpacity={0.9}
              onPress={handleClickerTap}
            >
              <Text style={styles.pawEmoji}>🐾</Text>
              <Text style={styles.pawLabel}>咔哒！</Text>
            </TouchableOpacity>
          </Animated.View>
          <Text style={styles.clickerHint}>做对瞬间点一下，1秒给奖</Text>
        </View>

        <View style={styles.studioHalf}>
          <View style={styles.ringWrap}>
            <Svg width={106} height={106} viewBox="0 0 100 100" style={{ transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={50} cy={50} r={42} stroke="#F3E6D8" strokeWidth={8} fill="none" />
              <Circle
                cx={50}
                cy={50}
                r={42}
                stroke={Colors.trust}
                strokeWidth={8}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={styles.ringTime}>
                {mins}:{secs}
              </Text>
              <Text style={styles.ringCap}>幼猫专注上限</Text>
            </View>
          </View>

          <View style={styles.ringBtns}>
            <TouchableOpacity
              style={styles.miniCta}
              onPress={() => setRunning((r) => !r)}
              activeOpacity={0.8}
            >
              <Text style={styles.miniCtaText}>
                {secondsLeft === 0 ? '🎉 完成' : running ? '⏸ 暂停' : '▶ 开始'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.miniGhost}
              onPress={() => {
                setRunning(false);
                setSecondsLeft(totalSec);
              }}
            >
              <Text style={styles.miniGhostText}>重置</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Progress & Tap-to-Check Checklist */}
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{card.title_zh}</Text>
            <Text style={styles.sub}>每天 1–2 次，打卡自动记入成长时间轴</Text>
          </View>
          <View style={styles.progressBadge}>
            <Text style={styles.progressBadgeText}>
              {doneCount} / {card.steps.length}
            </Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>

        <View style={styles.checkList}>
          {card.steps.map((s) => {
            const done = doneSet.has(s.step_no);
            return (
              <TouchableOpacity
                key={s.step_no}
                style={[styles.checkRow, done && styles.checkRowDone]}
                activeOpacity={0.75}
                onPress={() => toggleStep(s.step_no)}
              >
                <View style={[styles.checkCircle, done && styles.checkCircleDone]}>
                  <Text style={styles.checkMark}>{done ? '✓' : ''}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.checkTitle}>{s.title}</Text>
                  <Text style={styles.checkSub}>
                    {s.day_range} · {s.pass_tip}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Practice Video Coaching */}
      <View style={styles.card}>
        <Text style={styles.title}>🎬 练完不太顺？拍视频让我帮你挑毛病</Text>
        <Text style={styles.sub}>拍 10–30 秒练习视频，或点选刚刚遇到的情况</Text>

        <View style={styles.coachTopRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {[1, 2, 3, 5, 7].map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.dayMini, coachDay === d && styles.dayMiniActive]}
                onPress={() => setCoachDay(d)}
              >
                <Text style={[styles.dayMiniText, coachDay === d && { color: '#FFFFFF' }]}>
                  Day {d}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={styles.videoPickBtn}
            onPress={() => promptPickMedia(setCoachMedia)}
          >
            <Text numberOfLines={1} style={styles.videoPickText}>
              📹 拍/选视频
            </Text>
          </TouchableOpacity>
        </View>

        {coachMedia && (
          <View style={styles.mediaStrip}>
            {coachMedia.kind === '照片' ? (
              <Image source={{ uri: coachMedia.uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, { backgroundColor: '#EAE0D5', alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ fontSize: 18 }}>🎬</Text>
              </View>
            )}
            <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, fontWeight: '600', color: Colors.ink }}>
              {coachMedia.filename}
            </Text>
            <TouchableOpacity onPress={() => setCoachMedia(null)}>
              <Text style={{ fontSize: 12, color: Colors.muted }}>移除</Text>
            </TouchableOpacity>
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
          {COACH_PRESETS.map((p) => (
            <TouchableOpacity
              key={p.label}
              style={styles.presetChip}
              onPress={() => setCoachText(p.text)}
            >
              <Text numberOfLines={1} style={styles.presetText}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TextInput
          value={coachText}
          onChangeText={setCoachText}
          placeholder="说说刚刚哪一步卡住了（例如：掏冻干慢了 3 秒）..."
          placeholderTextColor={Colors.mutedLight}
          multiline
          style={styles.input}
        />

        <TouchableOpacity
          style={[styles.fullCta, coachLoading && { opacity: 0.65 }]}
          onPress={submitCoach}
          disabled={coachLoading}
          activeOpacity={0.8}
        >
          {coachLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.fullCtaText}>生成手把手纠偏</Text>
          )}
        </TouchableOpacity>

        {feedback && (
          <View style={styles.feedbackWrap}>
            <View style={styles.goodBox}>
              <Text style={styles.goodText}>👏 {feedback.strength_zh}</Text>
            </View>
            {feedback.issues_found.map((iss, i) => (
              <View key={i} style={styles.fixBox}>
                <Text style={styles.fixTitle}>🔍 {iss.dimension}</Text>
                <Text style={styles.fixBody}>{iss.diagnosis_zh}</Text>
                <Text style={styles.fixAction}>👉 下次这么改：{iss.fix_action_zh}</Text>
              </View>
            ))}
            <View style={styles.goalBox}>
              <Text style={styles.goalText}>
                {feedback.ready_for_next_step ? '🎉 ' : '💪 '}
                {feedback.next_session_goal_zh}
              </Text>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.pageX,
    paddingTop: 4,
    paddingBottom: 28,
    gap: Spacing.cardGap,
  },
  studioCard: {
    backgroundColor: '#FFF7EE',
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: '#F4DFCA',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  studioHalf: {
    flex: 1,
    alignItems: 'center',
  },
  pawClicker: {
    width: 106,
    height: 106,
    borderRadius: 53,
    backgroundColor: Colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.brandDeep,
    shadowOpacity: 0.34,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  pawEmoji: {
    fontSize: 32,
  },
  pawLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  clickerHint: {
    fontSize: 11,
    color: Colors.muted,
    marginTop: 9,
  },
  ringWrap: {
    width: 106,
    height: 106,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringTime: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  ringCap: {
    fontSize: 9.5,
    color: Colors.muted,
  },
  ringBtns: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  miniCta: {
    backgroundColor: Colors.brand,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  miniCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  miniGhost: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  miniGhostText: {
    color: Colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Spacing.cardPad,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  sub: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  progressBadge: {
    backgroundColor: Colors.brandSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  progressBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.brandDeep,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: '#F4EBE0',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
    backgroundColor: Colors.brand,
  },
  checkList: {
    gap: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: Radii.tile,
    borderWidth: 1.5,
    borderColor: Colors.line,
    backgroundColor: Colors.surfaceSoft,
  },
  checkRowDone: {
    backgroundColor: Colors.successSoft,
    borderColor: Colors.successBorder,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#D6CDC2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  checkTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  checkSub: {
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 2,
  },
  coachTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
    marginBottom: 8,
  },
  dayMini: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  dayMiniActive: {
    backgroundColor: Colors.ink,
    borderColor: Colors.ink,
  },
  dayMiniText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  videoPickBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.trustSoft,
    borderWidth: 1,
    borderColor: Colors.trustBorder,
    flexShrink: 0,
  },
  videoPickText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.trust,
  },
  mediaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#FAF5EE',
    marginBottom: 8,
  },
  thumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
  },
  presetRow: {
    gap: 6,
    paddingBottom: 10,
  },
  presetChip: {
    backgroundColor: Colors.brandSoft,
    borderWidth: 1,
    borderColor: Colors.brandBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9A3E13',
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: Radii.tile,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 54,
    fontSize: 13.5,
    color: Colors.ink,
    backgroundColor: Colors.surfaceSoft,
    textAlignVertical: 'top',
  },
  fullCta: {
    marginTop: 10,
    backgroundColor: Colors.brand,
    borderRadius: Radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  fullCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  feedbackWrap: {
    marginTop: 12,
    gap: 8,
  },
  goodBox: {
    backgroundColor: Colors.successSoft,
    borderRadius: Radii.tile,
    padding: 11,
  },
  goodText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#166534',
    lineHeight: 19,
  },
  fixBox: {
    backgroundColor: '#FFF7F0',
    borderWidth: 1,
    borderColor: '#FBD5BC',
    borderRadius: Radii.tile,
    padding: 12,
  },
  fixTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.brandDeep,
    marginBottom: 4,
  },
  fixBody: {
    fontSize: 12.5,
    color: Colors.inkSoft,
    lineHeight: 19,
  },
  fixAction: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ink,
    lineHeight: 19,
    marginTop: 6,
  },
  goalBox: {
    backgroundColor: Colors.trustSoft,
    borderRadius: Radii.tile,
    padding: 10,
  },
  goalText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.trust,
  },
});
