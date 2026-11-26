import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { AskResponse, CatProfile, MediaPayload, PrimarySource } from '../types/api';
import { pickFromCamera, promptPickMedia } from '../utils/mediaPicker';

interface AskScreenProps {
  cat: CatProfile;
  answer: AskResponse | null;
  loading: boolean;
  query: string;
  onChangeQuery: (text: string) => void;
  onAsk: (params: {
    query: string;
    mode?: 'general' | 'food_scan';
    media?: MediaPayload | null;
    overrideCatId?: string;
  }) => void;
  onOpenCitations: (citations: PrimarySource[]) => void;
  onGoTrain: () => void;
}

const QUICK_CHIPS = [
  { label: '🐾 坐下握手老扑手', query: '我想教4个月的小猫学会坐下和握手，但每次拿出冻干它就直接扑过来抓我手，静不下心怎么办？', mode: 'general' as const, catId: 'cat_tuanzi' },
  { label: '🥫 百合花能闻吗', query: '家里买了百合花，小猫能闻或者啃叶子吗？', mode: 'food_scan' as const },
  { label: '🐟 不爱吃零食怎么训', query: '我想训练小猫坐下和握手，但它根本不爱吃冻干零食怎么办？', mode: 'general' as const, catId: 'cat_naicha' },
  { label: '✂️ 剪指甲一直挣扎', query: '每次给小猫剪指甲就挣扎逃跑，怎么脱敏训练？', mode: 'general' as const },
  { label: '🧻 小猫乱尿床上', query: '小猫最近总尿床上不在猫砂盆尿怎么办？', mode: 'general' as const },
  { label: '🧳 进猫包就哈气', query: '每次去医院进航空箱就哈气挣扎，怎么训练不怕进猫包？', mode: 'general' as const },
  { label: '🚨 蹲砂盆尿不出', query: '公猫一直频繁进猫砂盆蹲着尿不出来还在嚎叫，在家喂什么药？', mode: 'general' as const, danger: true },
];

export const AskScreen: React.FC<AskScreenProps> = ({
  cat,
  answer,
  loading,
  query,
  onChangeQuery,
  onAsk,
  onOpenCitations,
  onGoTrain,
}) => {
  const [media, setMedia] = useState<MediaPayload | null>(null);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    setStepIdx(0);
  }, [answer?.primary_card_id, answer?.headline_zh]);

  const handleSubmit = (mode: 'general' | 'food_scan' = 'general') => {
    const clean = query.trim() || (mode === 'food_scan' ? '帮我看看这张配料表或食物小猫能不能吃' : '');
    if (!clean) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onAsk({ query: clean, mode, media });
  };

  const handleFoodScanShot = async () => {
    const shot = await pickFromCamera('photo');
    if (shot) {
      setMedia(shot);
      const q = '帮我扫雷这张猫粮配料表或食物照片，小猫能不能吃？';
      onChangeQuery(q);
      onAsk({ query: q, mode: 'food_scan', media: shot });
    }
  };

  const renderEmergency = () => {
    const alert = answer?.emergency_alert;
    if (!alert) return null;
    return (
      <View style={styles.emergencyCard}>
        <View style={styles.emergencyTop}>
          <Text style={styles.emergencyTitle}>🚨 立刻前往 24 小时宠物医院！</Text>
          <Text style={styles.emergencySub}>{alert.title_zh}</Text>
        </View>
        <View style={styles.emergencyBody}>
          <Text style={styles.bodyText}>{alert.reason_zh}</Text>
          {alert.immediate_actions_zh.map((act, idx) => (
            <View key={idx} style={styles.emergencyRow}>
              <View style={styles.emergencyNum}>
                <Text style={styles.emergencyNumText}>{idx + 1}</Text>
              </View>
              <Text style={styles.emergencyAct}>{act}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderFoodVerdict = () => {
    const fv = answer?.food_verdict;
    if (!fv) return null;
    const palette =
      fv.verdict === 'TOXIC'
        ? { bg: Colors.dangerSoft, border: Colors.dangerBorder, fg: Colors.dangerDeep }
        : fv.verdict === 'CAUTION'
        ? { bg: Colors.warnSoft, border: Colors.warnBorder, fg: Colors.warnText }
        : { bg: Colors.successSoft, border: Colors.successBorder, fg: Colors.success };

    return (
      <View style={[styles.foodBanner, { backgroundColor: palette.bg, borderColor: palette.border }]}>
        <Text style={[styles.foodBadge, { color: palette.fg }]}>{fv.badge_zh}</Text>
        <Text style={[styles.foodAction, { color: palette.fg }]}>{fv.action_zh}</Text>
      </View>
    );
  };

  const steps = answer?.steps ?? [];
  const activeStep = steps[stepIdx];
  const mainVideo = answer?.videos?.[0];
  const extraVideo = answer?.videos?.[1];

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Friendly Multimodal Composer Card */}
      <View style={styles.card}>
        <TextInput
          value={query}
          onChangeText={onChangeQuery}
          placeholder="说说小猫怎么了，或直接拍视频 / 拍配料表问我～"
          placeholderTextColor={Colors.mutedLight}
          multiline
          style={styles.input}
        />

        {media && (
          <View style={styles.mediaStrip}>
            {media.kind === '照片' ? (
              <Image source={{ uri: media.uri }} style={styles.mediaThumb} />
            ) : (
              <View style={[styles.mediaThumb, styles.videoThumbBox]}>
                <Text style={{ fontSize: 20 }}>🎬</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.mediaName}>
                {media.filename}
              </Text>
              <Text style={styles.mediaSub}>已附带{media.kind}（发送即分析）</Text>
            </View>
            <TouchableOpacity onPress={() => setMedia(null)} style={styles.removeBtn}>
              <Text style={styles.removeBtnText}>移除</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.actionRow}>
          <View style={styles.leftTools}>
            <TouchableOpacity
              style={styles.iconPill}
              onPress={() => promptPickMedia(setMedia)}
              activeOpacity={0.75}
            >
              <Text numberOfLines={1} style={styles.iconPillText}>
                📷 拍图/视频
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconPill, styles.scanPill]}
              onPress={handleFoodScanShot}
              activeOpacity={0.75}
            >
              <Text numberOfLines={1} style={[styles.iconPillText, { color: Colors.trust }]}>
                🥫 扫配料表
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.ctaBtn, loading && { opacity: 0.65 }]}
            onPress={() => handleSubmit('general')}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.ctaText}>问管家</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRow}
        >
          {QUICK_CHIPS.map((chip) => (
            <TouchableOpacity
              key={chip.label}
              style={[styles.quickChip, chip.danger && styles.quickChipDanger]}
              activeOpacity={0.75}
              onPress={() => {
                onChangeQuery(chip.query);
                onAsk({
                  query: chip.query,
                  mode: chip.mode,
                  media: null,
                  overrideCatId: chip.catId,
                });
              }}
            >
              <Text
                numberOfLines={1}
                style={[styles.quickChipText, chip.danger && { color: Colors.danger }]}
              >
                {chip.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Emergency Override */}
      {answer?.triage_level === 'EMERGENCY' && renderEmergency()}

      {/* Routine Consumer Answer Flow */}
      {answer && answer.triage_level === 'ROUTINE' && (
        <>
          {answer.welfare_note_zh ? (
            <View style={styles.welfareCard}>
              <Text style={styles.welfareTitle}>💛 别用喷水或打骂，小猫只会害怕躲开你</Text>
              <Text style={styles.welfareBody}>{answer.welfare_note_zh}</Text>
            </View>
          ) : null}

          {renderFoodVerdict()}

          {answer.media_observation_zh ? (
            <View style={styles.mediaObsCard}>
              <Text style={styles.mediaObsTitle}>👀 实拍画面观察</Text>
              <Text style={styles.mediaObsBody}>{answer.media_observation_zh}</Text>
            </View>
          ) : null}

          {/* 1. Hero Verdict Card + Authority Trust Bar */}
          <View style={styles.verdictCard}>
            <View style={styles.kickerPill}>
              <Text style={styles.kickerText}>✨ 给「{cat.name}」的专属方案</Text>
            </View>
            <Text style={styles.headline}>{answer.headline_zh}</Text>
            <Text style={styles.oneLiner}>{answer.one_liner_zh}</Text>

            <View style={styles.statGrid}>
              {(answer.quick_stats ?? []).map((st, i) => (
                <View key={i} style={styles.statTile}>
                  <Text style={styles.statIcon}>{st.icon}</Text>
                  <Text numberOfLines={1} style={styles.statLabel}>
                    {st.label}
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.authorityBar}
              activeOpacity={0.75}
              onPress={() => onOpenCitations(answer.citations ?? [])}
            >
              <Text numberOfLines={1} style={styles.authorityText}>
                🛡 {answer.authority_badge_zh}
              </Text>
              <Text numberOfLines={1} style={styles.authorityLink}>
                查看原论文 ↗
              </Text>
            </TouchableOpacity>
          </View>

          {/* 2. Visual Video Proof Cover Card */}
          {mainVideo && (
            <View style={styles.videoCard}>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => Linking.openURL(mainVideo.url)}
              >
                <LinearGradient
                  colors={['#273C47', '#145E63', '#EA7B43']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.videoPoster}
                >
                  <View style={styles.posterTop}>
                    <View style={styles.posterBadge}>
                      <Text style={styles.posterBadgeText}>{mainVideo.curation_badge_zh}</Text>
                    </View>
                    <View style={styles.posterBadge}>
                      <Text style={styles.posterBadgeText}>B站实拍示范 ↗</Text>
                    </View>
                  </View>

                  <View style={styles.playCircle}>
                    <Text style={styles.playIcon}>▶</Text>
                  </View>

                  <View>
                    <Text style={styles.posterTitle}>{mainVideo.title}</Text>
                    <Text style={styles.posterSub}>跟着真实案例照做，更有把握一次成功</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.videoBody}>
                <Text style={styles.watchLabel}>👀 看视频时重点盯住这 3 处：</Text>
                <View style={styles.watchTags}>
                  {mainVideo.watch_tags.map((tag, i) => (
                    <View key={i} style={styles.watchTag}>
                      <Text style={styles.watchTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
                {extraVideo && (
                  <TouchableOpacity
                    style={styles.moreVideoRow}
                    onPress={() => Linking.openURL(extraVideo.url)}
                  >
                    <Text numberOfLines={1} style={styles.moreVideoTitle}>
                      🎬 更多示范：{extraVideo.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.moreVideoGo}>
                      去看看 →
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* 3. Interactive Single-Step Card + Do-Not Pills */}
          {activeStep && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>跟着做（共 {steps.length} 步）</Text>
              <Text style={styles.sectionSub}>点按切换每一步，一次只专注 1 小步</Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.dayTabs}
              >
                {steps.map((s, idx) => {
                  const active = idx === stepIdx;
                  return (
                    <TouchableOpacity
                      key={`${s.step_no}-${idx}`}
                      style={[styles.dayPill, active && styles.dayPillActive]}
                      onPress={() => setStepIdx(idx)}
                      activeOpacity={0.8}
                    >
                      <Text
                        numberOfLines={1}
                        style={[styles.dayPillText, active && { color: '#FFFFFF' }]}
                      >
                        {s.day_range}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.stepStage}>
                <Text style={styles.stepTitle}>
                  {activeStep.day_range} · {activeStep.title}
                </Text>
                <Text style={styles.stepAction}>{activeStep.action_zh}</Text>
                <View style={styles.passPill}>
                  <Text style={styles.passText}>✅ 过关标准：{activeStep.pass_tip}</Text>
                </View>
                <View style={styles.tipPill}>
                  <Text style={styles.tipText}>💡 避坑提醒：{activeStep.avoid_tip}</Text>
                </View>

                <View style={styles.stepNavRow}>
                  <TouchableOpacity
                    style={[styles.ghostBtn, stepIdx === 0 && { opacity: 0.4 }]}
                    disabled={stepIdx === 0}
                    onPress={() => setStepIdx((n) => Math.max(0, n - 1))}
                  >
                    <Text style={styles.ghostText}>← 上一步</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.miniCta} onPress={onGoTrain}>
                    <Text style={styles.miniCtaText}>🐾 带响片跟练</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.ghostBtn, stepIdx === steps.length - 1 && { opacity: 0.4 }]}
                    disabled={stepIdx === steps.length - 1}
                    onPress={() => setStepIdx((n) => Math.min(steps.length - 1, n + 1))}
                  >
                    <Text style={styles.ghostText}>下一步 →</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.dontBar}>
                <Text style={styles.dontTitle}>🚫 千万别做</Text>
                <View style={styles.dontChips}>
                  {(answer.dont_do_pills ?? []).map((p, idx) => (
                    <View key={idx} style={styles.dontChip}>
                      <Text style={styles.dontChipText}>{p}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )}

          <Text style={styles.disclaimer}>{answer.disclaimer_zh}</Text>
        </>
      )}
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
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Spacing.cardPad,
    borderWidth: 1,
    borderColor: Colors.line,
    shadowColor: '#916134',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: Radii.tile,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 58,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.ink,
    backgroundColor: Colors.surfaceSoft,
    textAlignVertical: 'top',
  },
  mediaStrip: {
    marginTop: 9,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#FAF5EE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mediaThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  videoThumbBox: {
    backgroundColor: '#EAE0D5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  mediaSub: {
    fontSize: 11,
    color: Colors.muted,
    marginTop: 2,
  },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  removeBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.ink,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  leftTools: {
    flexDirection: 'row',
    gap: 7,
  },
  iconPill: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  scanPill: {
    backgroundColor: Colors.trustSoft,
    borderColor: Colors.trustBorder,
  },
  iconPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  ctaBtn: {
    backgroundColor: Colors.brand,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    minWidth: 78,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  quickRow: {
    gap: 7,
    paddingTop: 12,
  },
  quickChip: {
    backgroundColor: Colors.brandSoft,
    borderWidth: 1,
    borderColor: Colors.brandBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  quickChipDanger: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.dangerBorder,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9A3E13',
  },
  welfareCard: {
    backgroundColor: Colors.warnSoft,
    borderWidth: 1.5,
    borderColor: Colors.warnBorder,
    borderRadius: 18,
    padding: 13,
  },
  welfareTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.warnText,
    marginBottom: 4,
  },
  welfareBody: {
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.warnText,
  },
  foodBanner: {
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 13,
  },
  foodBadge: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  foodAction: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  mediaObsCard: {
    backgroundColor: Colors.trustSoft,
    borderWidth: 1,
    borderColor: Colors.trustBorder,
    borderRadius: 16,
    padding: 12,
  },
  mediaObsTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.trust,
    marginBottom: 3,
  },
  mediaObsBody: {
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.inkSoft,
  },
  verdictCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F4E6D8',
    shadowColor: '#916134',
    shadowOpacity: 0.09,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  kickerPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.brandSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    marginBottom: 8,
  },
  kickerText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.brandDeep,
  },
  headline: {
    fontSize: 18.5,
    fontWeight: '800',
    lineHeight: 25,
    color: Colors.ink,
  },
  oneLiner: {
    fontSize: 13.5,
    lineHeight: 21,
    color: '#57534E',
    marginTop: 7,
    marginBottom: 14,
  },
  statGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  statTile: {
    flex: 1,
    backgroundColor: '#FDF9F3',
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radii.tile,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 16,
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 4,
  },
  authorityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: Colors.trustSoft,
    borderWidth: 1,
    borderColor: Colors.trustBorder,
    borderRadius: Radii.tile,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  authorityText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.trust,
  },
  authorityLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.trust,
    flexShrink: 0,
  },
  videoCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  videoPoster: {
    padding: 16,
    minHeight: 142,
    justifyContent: 'space-between',
  },
  posterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  posterBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  posterBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  playCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  playIcon: {
    color: Colors.brandDeep,
    fontSize: 17,
    marginLeft: 2,
  },
  posterTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  posterSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
    marginTop: 2,
  },
  videoBody: {
    padding: 14,
  },
  watchLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.muted,
    marginBottom: 8,
  },
  watchTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  watchTag: {
    backgroundColor: '#FDF6EE',
    borderWidth: 1,
    borderColor: '#F5DFC9',
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  watchTagText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#7C3818',
  },
  moreVideoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  moreVideoTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.trust,
  },
  moreVideoGo: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.trust,
    flexShrink: 0,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  sectionSub: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
    marginBottom: 10,
  },
  dayTabs: {
    gap: 6,
    paddingBottom: 10,
  },
  dayPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.line,
    backgroundColor: '#FFFCF8',
  },
  dayPillActive: {
    backgroundColor: Colors.brand,
    borderColor: Colors.brand,
  },
  dayPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.muted,
  },
  stepStage: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radii.inner,
    borderWidth: 1,
    borderColor: Colors.lineWarm,
    padding: 14,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
  },
  stepAction: {
    fontSize: 13.5,
    lineHeight: 21,
    color: Colors.inkSoft,
    marginBottom: 10,
  },
  passPill: {
    backgroundColor: Colors.successSoft,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 7,
  },
  passText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.success,
    lineHeight: 17,
  },
  tipPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: '#F5C98A',
    borderStyle: 'dashed',
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  tipText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
  stepNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  ghostBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  ghostText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink,
  },
  miniCta: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.brand,
  },
  miniCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dontBar: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  dontTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.danger,
    marginBottom: 7,
  },
  dontChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dontChip: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dontChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.dangerDeep,
  },
  emergencyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderWidth: 2,
    borderColor: Colors.danger,
    overflow: 'hidden',
  },
  emergencyTop: {
    backgroundColor: Colors.danger,
    padding: 15,
  },
  emergencyTitle: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '800',
  },
  emergencySub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    marginTop: 3,
  },
  emergencyBody: {
    padding: 15,
  },
  bodyText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.ink,
    marginBottom: 12,
  },
  emergencyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 9,
  },
  emergencyNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.danger,
  },
  emergencyAct: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.ink,
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    color: Colors.mutedLight,
    paddingHorizontal: 8,
  },
});
