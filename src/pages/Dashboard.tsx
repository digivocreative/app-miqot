import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, Camera, ExternalLink, RefreshCw } from 'lucide-react';
import { Session } from '@supabase/supabase-js';

export default function Dashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [profile, setProfile] = useState<{
    name: string;
    slug: string;
    whatsapp_number: string;
    avatar_url: string;
  } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        getProfile(session.user.id);
      }
    });
  }, []);

  const getProfile = async (userId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('agents')
        .select(`name, slug, whatsapp_number, avatar_url`)
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile(data);
      }
    } catch (error: any) {
      console.error('Error loading user data!', error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user || !profile) return;

    try {
      setUpdating(true);
      const updates = {
        id: session.user.id,
        name: profile.name,
        slug: profile.slug,
        whatsapp_number: profile.whatsapp_number,
        avatar_url: profile.avatar_url,
        updated_at: new Date(),
      };

      const { error } = await supabase.from('agents').upsert(updates);

      if (error) {
        throw error;
      }
      alert('Profile updated!');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUpdating(true);
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);

      setProfile((prev) => (prev ? { ...prev, avatar_url: data.publicUrl } : null));
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
     return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="animate-spin h-8 w-8 text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold text-gray-900">Agent Dashboard</h1>
              </div>
            </div>
            <div className="flex items-center">
               <button
                  onClick={handleSignOut}
                  className="ml-4 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200"
                >
                  Sign Out
                </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
             <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
              <div>
                <h3 className="text-lg leading-6 font-medium text-gray-900">Profile Information</h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">Personal details and store information.</p>
              </div>
              {profile?.slug && (
                  <a href={`https://miqot.com/${profile.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Preview Toko Saya
                  </a>
              )}
            </div>
            <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
                <form onSubmit={updateProfile} className="p-6 space-y-6">
                    {/* Avatar */}
                     <div className="flex items-center space-x-6">
                        <div className="shrink-0 relative">
                            <img className="h-16 w-16 object-cover rounded-full" src={profile?.avatar_url || "https://via.placeholder.com/150"} alt="Current profile photo" />
                            <label className="absolute bottom-0 right-0 bg-white rounded-full p-1 shadow-md cursor-pointer border border-gray-200 hover:bg-gray-50">
                                <Camera className="h-4 w-4 text-gray-600" />
                                <input type="file" className="hidden" accept="image/*" onChange={uploadAvatar} disabled={updating}/>
                            </label>
                        </div>
                        <span className="inline-block h-8 w-8 rounded-full overflow-hidden bg-gray-100">
                             {/* Fallback svg handled by img src placeholder for now */}
                        </span>
                     </div>

                    <div className="grid grid-cols-6 gap-6">
                        <div className="col-span-6 sm:col-span-4">
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700">Name</label>
                            <input
                                type="text"
                                name="name"
                                id="name"
                                value={profile?.name || ''}
                                onChange={(e) => setProfile(prev => prev ? {...prev, name: e.target.value} : null)}
                                className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                            />
                        </div>

                         <div className="col-span-6 sm:col-span-4">
                            <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700">WhatsApp Number</label>
                             <input
                                type="text"
                                name="whatsapp_number"
                                id="whatsapp"
                                value={profile?.whatsapp_number || ''}
                                onChange={(e) => setProfile(prev => prev ? {...prev, whatsapp_number: e.target.value} : null)}
                                className="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md py-2 px-3 border"
                                placeholder="628..."
                            />
                        </div>

                        <div className="col-span-6 sm:col-span-4">
                            <label htmlFor="slug" className="block text-sm font-medium text-gray-700">Store Slug</label>
                             <div className="mt-1 flex rounded-md shadow-sm">
                                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                                    miqot.com/
                                </span>
                                <input
                                    type="text"
                                    name="slug"
                                    id="slug"
                                    value={profile?.slug || ''}
                                    onChange={(e) => setProfile(prev => prev ? {...prev, slug: e.target.value} : null)}
                                    className="focus:ring-indigo-500 focus:border-indigo-500 flex-1 block w-full rounded-none rounded-r-md sm:text-sm border-gray-300 py-2 px-3 border"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={updating}
                            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                        >
                            {updating ? <RefreshCw className="animate-spin h-5 w-5 mr-2" /> : null}
                            {updating ? 'Saving...' : 'Save'}
                        </button>
                    </div>

                </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
