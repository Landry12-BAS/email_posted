import { useState, useEffect } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, FileText, Trash2, Edit2, Eye } from 'lucide-react';
import { format } from 'date-fns';

interface Template {
  id: string;
  name: string;
  subject?: string;
  created_at: string;
  updated_at: string;
}

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('');

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const response = await api.get('/templates');
      setTemplates(response.data.templates || []);
    } catch (error) {
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    setName('');
    setSubject('');
    setHtmlContent('');
    setShowModal(true);
  };

  const handleEdit = async (templateId: string) => {
    try {
      const response = await api.get(`/templates/${templateId}`);
      const template = response.data.template;
      setEditingTemplate(template);
      setName(template.name);
      setSubject(template.subject || '');
      setHtmlContent(template.html_content);
      setShowModal(true);
    } catch (error) {
      toast.error('Failed to load template');
    }
  };

  const handleSave = async () => {
    if (!name || !htmlContent) {
      toast.error('Name and content are required');
      return;
    }

    try {
      if (editingTemplate) {
        await api.put(`/templates/${editingTemplate.id}`, {
          name,
          subject,
          html_content: htmlContent,
        });
        toast.success('Template updated');
      } else {
        await api.post('/templates', {
          name,
          subject,
          html_content: htmlContent,
        });
        toast.success('Template created');
      }
      setShowModal(false);
      fetchTemplates();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save template');
    }
  };

  const handleDelete = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      await api.delete(`/templates/${templateId}`);
      toast.success('Template deleted');
      fetchTemplates();
    } catch (error) {
      toast.error('Failed to delete template');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Templates</h1>
          <p className="text-gray-600 mt-1">Create and manage email templates</p>
        </div>
        <button onClick={handleCreate} className="btn btn-primary flex items-center gap-2">
          <Plus size={20} />
          New Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="mx-auto text-gray-400 mb-4" size={48} />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No templates yet</h3>
          <p className="text-gray-600 mb-6">Create your first email template to get started</p>
          <button onClick={handleCreate} className="btn btn-primary inline-flex items-center gap-2">
            <Plus size={20} />
            Create Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <div key={template.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 bg-primary-100 rounded-lg">
                  <FileText className="text-primary-600" size={24} />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(template.id)}
                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 hover:text-gray-900"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(template.id)}
                    className="p-2 hover:bg-red-50 rounded-lg text-red-600 hover:text-red-700"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{template.name}</h3>
              {template.subject && (
                <p className="text-sm text-gray-600 mb-4">{template.subject}</p>
              )}
              <p className="text-xs text-gray-500">
                Updated {format(new Date(template.updated_at), 'MMM d, yyyy')}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Template Editor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingTemplate ? 'Edit Template' : 'Create Template'}
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input"
                    placeholder="Template Name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="input"
                    placeholder="Email Subject"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Content *</label>
                  <textarea
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    className="input font-mono text-sm"
                    rows={15}
                    placeholder="Enter HTML content or use the rich text editor in campaign creation"
                  />
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button onClick={handleSave} className="btn btn-primary flex-1">
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




