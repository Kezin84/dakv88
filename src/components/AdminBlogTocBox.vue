<script setup lang="ts">
import { computed, nextTick } from 'vue'
import {
  DEFAULT_TOC_TITLE,
  DEFAULT_TOC_COUNT_LABEL,
  sanitizeBlogHtml,
  extractTocAndInjectHeadingIds,
  formatTocCountBadge,
  type TocItem,
} from '@/utils/blogSeo.js'

interface TocEditablePost {
  Title: string
  Focus_Keyword: string
  Content_HTML: string
  TOC_Enabled: boolean
  TOC_Max_Level: number
  TOC_Default_Open: boolean
  TOC_Title: string
  TOC_Count_Label: string
  TOC_Show_Count: boolean
  TOC_Custom_Labels: Record<string, string>
  TOC_Hidden_Ids: string[]
}

const props = defineProps<{
  post: TocEditablePost
}>()

const tocParsed = computed(() =>
  extractTocAndInjectHeadingIds(sanitizeBlogHtml(props.post.Content_HTML || ''), {
    maxLevel: Number(props.post.TOC_Max_Level) || 3,
    customLabels: props.post.TOC_Custom_Labels || {},
    hiddenIds: props.post.TOC_Hidden_Ids || [],
  }),
)

const liveTocItems = computed(() => tocParsed.value.tocItems)
const liveAllTocItems = computed(() => tocParsed.value.allTocItems)

const previewTitle = computed(() => props.post.TOC_Title.trim() || DEFAULT_TOC_TITLE)
const previewCountBadge = computed(() =>
  formatTocCountBadge(
    liveTocItems.value.length,
    props.post.TOC_Count_Label,
    props.post.TOC_Show_Count,
  ),
)

const hasCustomizations = computed(() =>
  liveAllTocItems.value.some((item) => Boolean(item.customText) || item.hidden),
)

const titleSuggestions = computed(() => {
  const list: Array<{ label: string; value: string }> = []
  const kw = String(props.post.Focus_Keyword || '').trim()
  const rawTitle = String(props.post.Title || '').trim()
  if (kw) {
    const cap = kw.charAt(0).toUpperCase() + kw.slice(1)
    list.push({ label: `Nội dung: ${cap}`, value: `Nội dung chính: ${cap}` })
    list.push({ label: `Mục lục ${kw}`, value: `Mục lục ${kw}` })
  }
  if (rawTitle) {
    const short = rawTitle.split(/[—–|:-]/)[0]?.trim().slice(0, 42) || rawTitle.slice(0, 42)
    if (short && (!kw || short.toLowerCase() !== kw.toLowerCase())) {
      list.push({ label: 'Theo tiêu đề bài', value: `Nội dung chính: ${short}` })
    }
  }
  list.push({ label: 'Nội dung chính', value: 'Nội dung chính bài viết' })
  list.push({ label: 'Mặc định', value: DEFAULT_TOC_TITLE })
  return list
})

const inputRefs = new Map<string, HTMLInputElement>()
function setInputRef(id: string, el: unknown) {
  if (el instanceof HTMLInputElement) inputRefs.set(id, el)
  else inputRefs.delete(id)
}

function getCustomLabel(id: string): string {
  return String(props.post.TOC_Custom_Labels?.[id] ?? '')
}

function setCustomLabel(id: string, value: string) {
  const next = { ...props.post.TOC_Custom_Labels }
  if (value.trim()) next[id] = value
  else delete next[id]
  props.post.TOC_Custom_Labels = next
}

function clearCustomLabel(id: string) {
  const next = { ...props.post.TOC_Custom_Labels }
  delete next[id]
  props.post.TOC_Custom_Labels = next
}

function copyOriginalToInput(item: TocItem) {
  if (item.hidden) return
  setCustomLabel(item.id, item.originalText)
  nextTick(() => {
    const el = inputRefs.get(item.id)
    if (el) {
      el.focus()
      el.select()
    }
  })
}

function toggleHidden(id: string) {
  const list = Array.isArray(props.post.TOC_Hidden_Ids) ? [...props.post.TOC_Hidden_Ids] : []
  const idx = list.indexOf(id)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(id)
  props.post.TOC_Hidden_Ids = list
}

function resetAll() {
  props.post.TOC_Custom_Labels = {}
  props.post.TOC_Hidden_Ids = []
}
</script>

<template>
  <div class="panel-card toc-admin-card">
    <div class="toc-head">
      <div>
        <h3><i class="fas fa-list-ol"></i> Mục lục tự động (Auto-TOC chuẩn SEO)</h3>
        <p class="toc-sub">
          Tùy biến tiêu đề hộp mục lục, nhãn đếm số mục, đổi tên rút gọn hoặc ẩn từng dòng H2–H4 mà không làm thay đổi thẻ heading gốc trong bài.
        </p>
      </div>
      <label class="toc-switch">
        <input v-model="post.TOC_Enabled" type="checkbox" />
        <span>{{ post.TOC_Enabled ? 'Đang bật TOC' : 'Đang tắt TOC' }}</span>
      </label>
    </div>

    <template v-if="post.TOC_Enabled">
      <div class="toc-grid">
        <div class="toc-field">
          <label>Tiêu đề hộp Mục lục</label>
          <input
            v-model="post.TOC_Title"
            type="text"
            :placeholder="DEFAULT_TOC_TITLE"
          />
          <div class="toc-chips">
            <button
              v-for="sug in titleSuggestions"
              :key="sug.value"
              type="button"
              class="toc-chip"
              @click="post.TOC_Title = sug.value"
            >
              {{ sug.label }}
            </button>
          </div>
        </div>

        <div class="toc-field">
          <div class="toc-label-row">
            <label>Nhãn đếm mục (cạnh tiêu đề)</label>
            <label class="toc-inline-check">
              <input v-model="post.TOC_Show_Count" type="checkbox" />
              <span>Hiện số mục</span>
            </label>
          </div>
          <input
            v-model="post.TOC_Count_Label"
            type="text"
            :disabled="!post.TOC_Show_Count"
            :placeholder="`${DEFAULT_TOC_COUNT_LABEL} (VD: phần, bước, nội dung...)`"
          />
        </div>

        <div class="toc-field">
          <label>Cấp heading quét tự động</label>
          <select v-model.number="post.TOC_Max_Level">
            <option :value="2">Chỉ lấy thẻ H2</option>
            <option :value="3">Lấy H2 + H3 (Khuyên dùng)</option>
            <option :value="4">Lấy đầy đủ H2 + H3 + H4</option>
          </select>
        </div>

        <div class="toc-field">
          <label>Trạng thái hiển thị ban đầu</label>
          <select v-model="post.TOC_Default_Open">
            <option :value="true">Mở sẵn mục lục</option>
            <option :value="false">Thu gọn (bấm mới mở)</option>
          </select>
        </div>
      </div>

      <!-- LIVE TOC PREVIEW + INLINE RENAME & HIDE -->
      <div class="toc-preview-box">
        <div class="toc-pv-head">
          <div class="toc-pv-title">
            <i class="fas fa-list-ul"></i>
            <strong>{{ previewTitle }}</strong>
            <span v-if="previewCountBadge" class="toc-count-pill">{{ previewCountBadge }}</span>
          </div>
          <button
            v-if="hasCustomizations"
            type="button"
            class="toc-reset-btn"
            @click="resetAll"
          >
            <i class="fas fa-undo"></i> Đặt lại mặc định
          </button>
        </div>

        <div v-if="!liveAllTocItems.length" class="toc-empty">
          Chưa phát hiện thẻ <strong>H2 / H3</strong> nào trong bài viết. Hãy định dạng tiêu đề bằng H2/H3 trong trình soạn thảo — mục lục sẽ tự động sinh tại đây!
        </div>

        <template v-else>
          <p class="toc-tip">
            Nhập trực tiếp vào từng dòng để đổi tên hiển thị trong Mục lục, bấm <i class="fas fa-pen"></i> để chép chữ gốc sửa nhanh, hoặc bấm <i class="fas fa-eye"></i> để ẩn mục khỏi Mục lục.
          </p>
          <ol class="toc-rows">
            <li
              v-for="item in liveAllTocItems"
              :key="item.id"
              :class="[
                `lvl-${item.level}`,
                {
                  'is-hidden': item.hidden,
                  'is-renamed': Boolean(item.customText) && !item.hidden,
                },
              ]"
            >
              <span class="toc-row-num" :class="{ 'is-off': item.hidden }">
                {{ item.hidden ? 'Ẩn' : `${item.number}.` }}
              </span>
              <div class="toc-row-input-wrap">
                <input
                  :ref="(el) => setInputRef(item.id, el)"
                  type="text"
                  class="toc-row-input"
                  :value="getCustomLabel(item.id)"
                  :placeholder="item.originalText"
                  :disabled="item.hidden"
                  :title="`Tiêu đề gốc trong bài: ${item.originalText}`"
                  @input="setCustomLabel(item.id, ($event.target as HTMLInputElement).value)"
                />
                <button
                  v-if="!item.hidden && !getCustomLabel(item.id)"
                  type="button"
                  class="toc-mini-btn"
                  title="Chép tiêu đề gốc để chỉnh sửa nhanh"
                  @click="copyOriginalToInput(item)"
                >
                  <i class="fas fa-pen"></i>
                </button>
                <button
                  v-else-if="!item.hidden && getCustomLabel(item.id)"
                  type="button"
                  class="toc-mini-btn is-reset"
                  title="Khôi phục theo tiêu đề gốc"
                  @click="clearCustomLabel(item.id)"
                >
                  <i class="fas fa-undo"></i>
                </button>
              </div>
              <code class="toc-anchor">#{{ item.id }}</code>
              <button
                type="button"
                class="toc-eye-btn"
                :class="{ 'is-off': item.hidden }"
                :title="item.hidden ? 'Hiện lại mục này trong Mục lục' : 'Ẩn mục này khỏi Mục lục'"
                @click="toggleHidden(item.id)"
              >
                <i :class="item.hidden ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
              </button>
            </li>
          </ol>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.toc-admin-card {
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}

.toc-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.toc-head h3 {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 800;
  color: #0f172a;
}

.toc-head h3 i {
  color: var(--kv-blue, #0050b3);
  margin-right: 6px;
}

.toc-sub {
  margin: 0;
  font-size: 0.82rem;
  color: #64748b;
}

.toc-switch {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.84rem;
  font-weight: 700;
  color: #0f172a;
  cursor: pointer;
  padding: 5px 10px;
  border-radius: 999px;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
}

.toc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.toc-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.toc-field label {
  font-size: 0.8rem;
  font-weight: 700;
  color: #334155;
}

.toc-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.toc-inline-check {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
}

.toc-field input[type='text'],
.toc-field select {
  width: 100%;
  box-sizing: border-box;
  padding: 0.55rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 9px;
  font-size: 0.86rem;
  font-family: inherit;
  color: #0f172a;
  background: #fff;
}

.toc-field input:disabled {
  background: #f1f5f9;
  color: #94a3b8;
}

.toc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 2px;
}

.toc-chip {
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 0.73rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  cursor: pointer;
}

.toc-chip:hover {
  background: #dbeafe;
}

.toc-preview-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-left: 3px solid var(--kv-blue, #0050b3);
  border-radius: 12px;
  padding: 12px 14px;
}

.toc-pv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.toc-pv-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  color: #0f172a;
}

.toc-pv-title i {
  color: var(--kv-blue, #0050b3);
}

.toc-count-pill {
  font-size: 0.74rem;
  font-weight: 800;
  padding: 2px 9px;
  border-radius: 999px;
  background: #e0f2fe;
  color: #0369a1;
}

.toc-reset-btn {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
  font-size: 0.76rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 8px;
  cursor: pointer;
}

.toc-empty {
  font-size: 0.82rem;
  color: #64748b;
  line-height: 1.5;
}

.toc-tip {
  margin: 0 0 8px;
  font-size: 0.76rem;
  color: #64748b;
}

.toc-rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.toc-rows li {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 8px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e2e8f0;
  min-width: 0;
}

.toc-rows li.lvl-3 {
  margin-left: 16px;
}

.toc-rows li.lvl-4 {
  margin-left: 32px;
}

.toc-rows li.is-renamed {
  border-color: #93c5fd;
  background: #eff6ff;
}

.toc-rows li.is-hidden {
  opacity: 0.56;
  border-style: dashed;
  background: transparent;
}

.toc-row-num {
  font-size: 0.76rem;
  font-weight: 800;
  color: var(--kv-blue, #0050b3);
  min-width: 26px;
  flex-shrink: 0;
}

.toc-row-num.is-off {
  color: #94a3b8;
}

.toc-row-input-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.toc-row-input {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 0.82rem;
  color: #0f172a;
  background: #f8fafc;
}

.toc-row-input:focus {
  outline: none;
  border-color: var(--kv-blue, #0050b3);
  background: #fff;
}

.toc-row-input:disabled {
  background: transparent;
  border-color: transparent;
}

.toc-mini-btn,
.toc-eye-btn {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.74rem;
  cursor: pointer;
  flex-shrink: 0;
}

.toc-mini-btn:hover,
.toc-eye-btn:hover {
  border-color: var(--kv-blue, #0050b3);
  color: var(--kv-blue, #0050b3);
}

.toc-eye-btn.is-off {
  color: #dc2626;
  border-color: #fecaca;
  background: #fef2f2;
}

.toc-anchor {
  font-size: 0.7rem;
  color: #94a3b8;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 0;
}

@media (max-width: 760px) {
  .toc-grid {
    grid-template-columns: 1fr;
  }
  .toc-anchor {
    display: none;
  }
}
</style>
