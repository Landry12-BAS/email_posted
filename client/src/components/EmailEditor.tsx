import { useState, useRef } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Image, Link, Type, AlignLeft } from 'lucide-react';
import { api } from '../services/api';
import toast from 'react-hot-toast';

interface EmailEditorProps {
  content: string;
  onChange: (content: string) => void;
  subject: string;
  onSubjectChange: (subject: string) => void;
}

export default function EmailEditor({ content, onChange, subject, onSubjectChange }: EmailEditorProps) {
  const [showImageUpload, setShowImageUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const imageUrl = response.data.url;
      const quill = (document.querySelector('.ql-editor') as any)?.__quill;
      
      if (quill) {
        const range = quill.getSelection();
        quill.insertEmbed(range?.index || 0, 'image', imageUrl);
      } else {
        // Fallback: insert image HTML
        const imgHtml = `<img src="${imageUrl}" alt="Uploaded image" style="max-width: 100%; height: auto;" />`;
        onChange(content + imgHtml);
      }

      toast.success('Image uploaded successfully');
      setShowImageUpload(false);
    } catch (error) {
      toast.error('Failed to upload image');
    }
  };

  const modules = {
    toolbar: {
      container: [
        [{ header: [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ align: [] }],
        ['link', 'image'],
        [{ color: [] }, { background: [] }],
        ['clean'],
      ],
      handlers: {
        image: () => {
          fileInputRef.current?.click();
        },
      },
    },
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Subject
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
          className="input"
          placeholder="Email subject line"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Email Content
        </label>
        <div className="border border-gray-300 rounded-lg overflow-hidden">
          <ReactQuill
            theme="snow"
            value={content}
            onChange={onChange}
            modules={modules}
            placeholder="Write your email content here..."
            style={{ minHeight: '400px' }}
          />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </div>

      <div className="text-sm text-gray-600">
        <p>💡 Tip: Use the toolbar to format your email. Click the image icon to upload images.</p>
      </div>
    </div>
  );
}




