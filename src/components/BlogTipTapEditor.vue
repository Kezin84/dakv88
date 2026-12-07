<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import { Table } from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import { uploadSeoImage } from '@/services/blogApi'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
}>()

const rawMode = ref(false)
const rawHtml = ref(props.modelValue || '')
const uploadingImg = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const CustomImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      'data-caption': {
        default: null,
        parseHTML: (el) => el.getAttribute('data-caption'),
        renderHTML: (attrs) => (attrs['data-caption'] ? { 'data-caption': attrs['data-caption'] } : {}),
      },
    }
  },
})

const editor = useEditor({
  content: props.modelValue || '',
  extensions: [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: false,
      underline: false,
    }),
    Underline,
    Link.configure({
      openOnClick: false,
      HTMLAttributes: { class: 'blog-link' },
    }),
    CustomImage.configure({ inline: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Placeholder.configure({
      placeholder: 'Bắt đầu viết bài chuẩn SEO (nhớ đưa từ khóa chính trong 80–100 từ đầu, chia H2/H3 rõ ràng)...',
    }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
  ],
  onUpdate: ({ editor: ed }) => {
    const html = ed.getHTML()
    rawHtml.value = html
    emit('update:modelValue', html)
  },
})

watch(
  () => props.modelValue,
  (val) => {
    const next = val || ''
    if (rawHtml.value !== next) rawHtml.value = next
    if (editor.value && editor.value.getHTML() !== next) {
      editor.value.commands.setContent(next, { emitUpdate: false })
    }
  },
)

function toggleRawMode() {
  if (rawMode.value) {
    // Switching back from HTML to Visual
    editor.value?.commands.setContent(rawHtml.value || '', { emitUpdate: false })
    emit('update:modelValue', rawHtml.value || '')
    rawMode.value = false
  } else {
    rawHtml.value = editor.value?.getHTML() || props.modelValue || ''
    rawMode.value = true
  }
}

function onRawInput() {
  emit('update:modelValue', rawHtml.value)
}

function setLink() {
  if (!editor.value) return
  const prev = editor.value.getAttributes('link').href || ''
  const url = window.prompt('Nhập URL liên kết (nội bộ như /blog/... hoặc link ngoài https://...):', prev)
  if (url === null) return
  const clean = url.trim()
  if (!clean) {
    editor.value.chain().focus().unsetLink().run()
    return
  }
  const isExternal = /^https?:\/\//i.test(clean)
  editor.value
    .chain()
    .focus()
    .extendMarkRange('link')
    .setLink({
      href: clean,
      target: isExternal ? '_blank' : null,
      rel: isExternal ? 'noopener noreferrer' : null,
    })
    .run()
}

function insertImageByUrl() {
  if (!editor.value) return
  const src = window.prompt('Nhập URL ảnh (WebP/JPG/PNG):')
  if (!src || !src.trim()) return
  const alt = window.prompt('Nhập thẻ ALT mô tả ảnh chuẩn SEO (bắt buộc):', '')
  if (alt === null) return
  const caption = window.prompt('Chú thích ảnh hiển thị dưới hình (bỏ trống nếu không cần):', '') || ''
  editor.value
    .chain()
    .focus()
    .setImage({
      src: src.trim(),
      alt: alt.trim() || 'Hình minh họa bài viết',
      ...({ 'data-caption': caption.trim() || null } as Record<string, unknown>),
    })
    .run()
}

async function onFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !editor.value) return
  uploadingImg.value = true
  try {
    const url = await uploadSeoImage(file, 'blog')
    const alt = window.prompt('Nhập thẻ ALT mô tả ảnh chuẩn SEO:', file.name.replace(/\.[^.]+$/, '')) || 'Hình minh họa'
    const caption = window.prompt('Chú thích dưới ảnh (tùy chọn):', '') || ''
    editor.value
      .chain()
      .focus()
      .setImage({
        src: url,
        alt: alt.trim(),
        ...({ 'data-caption': caption.trim() || null } as Record<string, unknown>),
      })
      .run()
  } catch (err: unknown) {
    window.alert(`Upload ảnh thất bại: ${(err as Error)?.message || 'Kiểm tra cấu hình Cloudinary trên Worker.'}`)
  } finally {
    uploadingImg.value = false
  }
}

onBeforeUnmount(() => {
  editor.value?.destroy()
})
</script>

<template>
  <div class="editor-wrapper">
    <div v-if="editor" class="editor-toolbar">
      <div class="tb-group">
        <button
          type="button"
          :class="{ active: editor.isActive('heading', { level: 2 }) }"
          title="Tiêu đề H2 (Mục lớn)"
          @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
        >
          H2
        </button>
        <button
          type="button"
          :class="{ active: editor.isActive('heading', { level: 3 }) }"
          title="Tiêu đề H3 (Mục con)"
          @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
        >
          H3
        </button>
        <button
          type="button"
          :class="{ active: editor.isActive('heading', { level: 4 }) }"
          title="Tiêu đề H4"
          @click="editor.chain().focus().toggleHeading({ level: 4 }).run()"
        >
          H4
        </button>
      </div>

      <div class="tb-group">
        <button type="button" :class="{ active: editor.isActive('bold') }" title="In đậm" @click="editor.chain().focus().toggleBold().run()">
          <i class="fas fa-bold"></i>
        </button>
        <button type="button" :class="{ active: editor.isActive('italic') }" title="In nghiêng" @click="editor.chain().focus().toggleItalic().run()">
          <i class="fas fa-italic"></i>
        </button>
        <button type="button" :class="{ active: editor.isActive('underline') }" title="Gạch chân" @click="editor.chain().focus().toggleUnderline().run()">
          <i class="fas fa-underline"></i>
        </button>
      </div>

      <div class="tb-group">
        <button type="button" :class="{ active: editor.isActive('bulletList') }" title="Danh sách gạch đầu dòng" @click="editor.chain().focus().toggleBulletList().run()">
          <i class="fas fa-list-ul"></i>
        </button>
        <button type="button" :class="{ active: editor.isActive('orderedList') }" title="Danh sách đánh số" @click="editor.chain().focus().toggleOrderedList().run()">
          <i class="fas fa-list-ol"></i>
        </button>
        <button type="button" :class="{ active: editor.isActive('blockquote') }" title="Trích dẫn / Hộp lưu ý" @click="editor.chain().focus().toggleBlockquote().run()">
          <i class="fas fa-quote-left"></i>
        </button>
      </div>

      <div class="tb-group">
        <button type="button" :class="{ active: editor.isActive('link') }" title="Chèn liên kết" @click="setLink">
          <i class="fas fa-link"></i>
        </button>
        <button type="button" title="Chèn ảnh từ URL" @click="insertImageByUrl">
          <i class="far fa-image"></i>
        </button>
        <button type="button" :disabled="uploadingImg" title="Tải ảnh lên WebP (Firebase Storage)" @click="fileInputRef?.click()">
          <i :class="uploadingImg ? 'fas fa-spinner fa-spin' : 'fas fa-upload'"></i>
        </button>
        <input ref="fileInputRef" type="file" accept="image/*" style="display: none" @change="onFileSelected" />
      </div>

      <div class="tb-group">
        <button
          type="button"
          title="Chèn bảng so sánh 3x3"
          @click="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"
        >
          <i class="fas fa-table"></i>
        </button>
        <button
          v-if="editor.isActive('table')"
          type="button"
          title="Thêm hàng bảng"
          @click="editor.chain().focus().addRowAfter().run()"
        >
          +Hàng
        </button>
        <button
          v-if="editor.isActive('table')"
          type="button"
          title="Xóa bảng"
          @click="editor.chain().focus().deleteTable().run()"
        >
          Xóa bảng
        </button>
      </div>

      <div class="tb-group tb-right">
        <button type="button" :class="{ active: rawMode }" @click="toggleRawMode">
          <i class="fas fa-code"></i> {{ rawMode ? 'Soạn thảo trực quan' : 'Mã HTML' }}
        </button>
      </div>
    </div>

    <textarea
      v-if="rawMode"
      v-model="rawHtml"
      class="raw-html-area"
      rows="18"
      spellcheck="false"
      @input="onRawInput"
    ></textarea>
    <EditorContent v-else :editor="editor" class="editor-body" />
  </div>
</template>

<style scoped>
.editor-wrapper {
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
}

.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.tb-group {
  display: inline-flex;
  gap: 4px;
  padding-right: 6px;
  border-right: 1px solid #e2e8f0;
}

.tb-group:last-child {
  border-right: none;
}

.tb-right {
  margin-left: auto;
}

.editor-toolbar button {
  padding: 5px 9px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: #334155;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
}

.editor-toolbar button:hover {
  background: #e2e8f0;
}

.editor-toolbar button.active {
  background: var(--kv-blue);
  color: #fff;
}

.raw-html-area {
  width: 100%;
  border: none;
  padding: 1rem;
  font-family: Consolas, Monaco, monospace;
  font-size: 0.88rem;
  line-height: 1.6;
  outline: none;
  resize: vertical;
}

.editor-body :deep(.ProseMirror) {
  min-height: 360px;
  padding: 1.15rem 1.25rem;
  outline: none;
  font-size: 0.98rem;
  line-height: 1.75;
  color: #1e293b;
}

.editor-body :deep(.ProseMirror h2) {
  font-size: 1.35rem;
  font-weight: 800;
  color: var(--kv-blue);
  margin: 1.25rem 0 0.6rem;
}

.editor-body :deep(.ProseMirror h3) {
  font-size: 1.12rem;
  font-weight: 700;
  margin: 1rem 0 0.45rem;
}

.editor-body :deep(.ProseMirror p) {
  margin-bottom: 0.75rem;
}

.editor-body :deep(.ProseMirror ul),
.editor-body :deep(.ProseMirror ol) {
  margin: 0.6rem 0 0.9rem 1.4rem;
  list-style: revert;
}

.editor-body :deep(.ProseMirror blockquote) {
  padding: 0.75rem 1rem;
  border-left: 4px solid var(--kv-green);
  background: #f0fdf4;
  margin: 0.9rem 0;
}

.editor-body :deep(.ProseMirror table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0;
}

.editor-body :deep(.ProseMirror th),
.editor-body :deep(.ProseMirror td) {
  border: 1px solid #cbd5e1;
  padding: 8px 10px;
}

.editor-body :deep(.ProseMirror th) {
  background: #eff6ff;
  font-weight: 700;
}

.editor-body :deep(.ProseMirror img) {
  max-width: 100%;
  border-radius: 10px;
  margin: 0.75rem 0;
}
</style>
