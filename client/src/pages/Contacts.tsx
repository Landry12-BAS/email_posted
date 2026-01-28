import { useState, useEffect } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Users, Mail, Trash2, Edit2, Upload } from 'lucide-react';

interface ContactList {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

interface Contact {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  company?: string;
}

const parseCSVRow = (line: string) => {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
};

const normalizeHeader = (h: string) => h.trim().toLowerCase().replace(/\s+/g, '_');

export default function Contacts() {
  const [lists, setLists] = useState<ContactList[]>([]);
  const [selectedList, setSelectedList] = useState<string | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showListModal, setShowListModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [listName, setListName] = useState('');
  const [listDescription, setListDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactFirstName, setContactFirstName] = useState('');
  const [contactLastName, setContactLastName] = useState('');
  const [contactCompany, setContactCompany] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLists();
  }, []);

  useEffect(() => {
    if (selectedList) {
      fetchContacts(selectedList);
    }
  }, [selectedList]);

  const fetchLists = async () => {
    try {
      const response = await api.get('/contacts/lists');
      setLists(response.data.lists || []);
      if (response.data.lists?.length > 0 && !selectedList) {
        setSelectedList(response.data.lists[0].id);
      }
    } catch (error) {
      toast.error('Failed to load contact lists');
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async (listId: string) => {
    try {
      const response = await api.get(`/contacts/lists/${listId}/contacts`);
      setContacts(response.data.contacts || []);
    } catch (error) {
      toast.error('Failed to load contacts');
    }
  };

  const handleCreateList = async () => {
    if (!listName) {
      toast.error('List name is required');
      return;
    }

    try {
      await api.post('/contacts/lists', {
        name: listName,
        description: listDescription,
      });
      toast.success('Contact list created');
      setShowListModal(false);
      setListName('');
      setListDescription('');
      fetchLists();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create list');
    }
  };

  const handleAddContact = async () => {
    if (!contactEmail || !selectedList) {
      toast.error('Email is required');
      return;
    }

    try {
      await api.post(`/contacts/lists/${selectedList}/contacts`, {
        email: contactEmail,
        first_name: contactFirstName,
        last_name: contactLastName,
        company: contactCompany,
      });
      toast.success('Contact added');
      setShowContactModal(false);
      setContactEmail('');
      setContactFirstName('');
      setContactLastName('');
      setContactCompany('');
      fetchContacts(selectedList);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add contact');
    }
  };

  const handleBulkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedList) return;

    const text = await file.text();
    const normalizedText = text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .trim();

    // TXT support: allow semicolon-separated emails in one line (like "a@b.com ; c@d.com")
    // Also allow one-email-per-line.
    const looksLikeSemicolonList = normalizedText.includes(';') && !normalizedText.includes('\n') && !normalizedText.includes(',');
    if (file.name.toLowerCase().endsWith('.txt') || looksLikeSemicolonList) {
      const emails = normalizedText
        .split(/[\n;]+/g)
        .map((s) => s.trim())
        .filter(Boolean);

      const contacts = emails.map((email) => ({ email, first_name: '', last_name: '', company: '' }));

      if (contacts.length === 0) {
        toast.error('TXT is empty');
        e.target.value = '';
        return;
      }

      try {
        const res = await api.post(`/contacts/lists/${selectedList}/contacts/bulk`, { contacts });
        const { added, skipped, invalid } = res.data || {};
        toast.success(`Imported ${added ?? 0} contacts (skipped ${skipped ?? 0}, invalid ${invalid ?? 0})`);
        fetchContacts(selectedList);
      } catch (error: any) {
        toast.error(error.response?.data?.error || 'Failed to import contacts');
      } finally {
        e.target.value = '';
      }

      return;
    }

    const lines = normalizedText
      .split('\n')
      .filter((line) => line.trim());

    if (lines.length === 0) {
      toast.error('CSV is empty');
      e.target.value = '';
      return;
    }

    // Support optional header row. Expected headers: email, first_name, last_name, company
    const firstRow = parseCSVRow(lines[0]).map((c) => c.replace(/^\uFEFF/, '')); // strip BOM
    const headerCells = firstRow.map(normalizeHeader);
    const hasHeader = headerCells.includes('email');

    const idx = {
      email: hasHeader ? headerCells.indexOf('email') : 0,
      first_name: hasHeader ? headerCells.indexOf('first_name') : 1,
      last_name: hasHeader ? headerCells.indexOf('last_name') : 2,
      company: hasHeader ? headerCells.indexOf('company') : 3,
    };

    const dataLines = hasHeader ? lines.slice(1) : lines;
    const contacts = dataLines
      .map((line) => parseCSVRow(line))
      .map((parts) => ({
        email: (parts[idx.email] || '').trim(),
        first_name: (parts[idx.first_name] || '').trim(),
        last_name: (parts[idx.last_name] || '').trim(),
        company: (parts[idx.company] || '').trim(),
      }))
      .filter((c) => c.email);

    try {
      const res = await api.post(`/contacts/lists/${selectedList}/contacts/bulk`, { contacts });
      const { added, skipped, invalid } = res.data || {};
      toast.success(`Imported ${added ?? 0} contacts (skipped ${skipped ?? 0}, invalid ${invalid ?? 0})`);
      fetchContacts(selectedList);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to import contacts');
    } finally {
      // allow re-selecting the same file again
      e.target.value = '';
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;

    try {
      await api.delete(`/contacts/${contactId}`);
      toast.success('Contact deleted');
      if (selectedList) fetchContacts(selectedList);
    } catch (error) {
      toast.error('Failed to delete contact');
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
          <h1 className="text-3xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-600 mt-1">Manage your contact lists and recipients</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowListModal(true)}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Plus size={20} />
            New List
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Lists</h2>
            <div className="space-y-2">
              {lists.map((list) => (
                <button
                  key={list.id}
                  onClick={() => setSelectedList(list.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                    selectedList === list.id
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <div className="font-medium">{list.name}</div>
                  {list.description && (
                    <div className="text-sm text-gray-500 mt-1">{list.description}</div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          {selectedList ? (
            <div className="card">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-semibold text-gray-900">
                  {lists.find((l) => l.id === selectedList)?.name}
                </h2>
                <div className="flex gap-3">
                  <label className="btn btn-secondary flex items-center gap-2 cursor-pointer">
                    <Upload size={18} />
                    Import CSV/TXT
                    <input
                      type="file"
                      accept=".csv,.txt,text/plain"
                      onChange={handleBulkImport}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() => setShowContactModal(true)}
                    className="btn btn-primary flex items-center gap-2"
                  >
                    <Plus size={18} />
                    Add Contact
                  </button>
                </div>
              </div>

              {contacts.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-600 mb-4">No contacts in this list</p>
                  <button onClick={() => setShowContactModal(true)} className="btn btn-primary">
                    Add First Contact
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Email
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Company
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {contacts.map((contact) => (
                        <tr key={contact.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900">{contact.email}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {contact.first_name} {contact.last_name}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{contact.company}</td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleDeleteContact(contact.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="card text-center py-12">
              <Users className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600">Select a contact list or create a new one</p>
            </div>
          )}
        </div>
      </div>

      {/* List Modal */}
      {showListModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Create Contact List</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                <input
                  type="text"
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                  className="input"
                  placeholder="My Contact List"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={listDescription}
                  onChange={(e) => setListDescription(e.target.value)}
                  className="input"
                  rows={3}
                  placeholder="Optional description"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowListModal(false);
                    setListName('');
                    setListDescription('');
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button onClick={handleCreateList} className="btn btn-primary flex-1">
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Add Contact</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="input"
                  placeholder="contact@example.com"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    value={contactFirstName}
                    onChange={(e) => setContactFirstName(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    value={contactLastName}
                    onChange={(e) => setContactLastName(e.target.value)}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Company</label>
                <input
                  type="text"
                  value={contactCompany}
                  onChange={(e) => setContactCompany(e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowContactModal(false);
                    setContactEmail('');
                    setContactFirstName('');
                    setContactLastName('');
                    setContactCompany('');
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button onClick={handleAddContact} className="btn btn-primary flex-1">
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




