-- Create traveller_profiles table
CREATE TABLE IF NOT EXISTS public.traveller_profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    interests TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create travel_history table
CREATE TABLE IF NOT EXISTS public.travel_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    destination TEXT NOT NULL,
    days INTEGER NOT NULL,
    from_date DATE NOT NULL,
    to_date DATE NOT NULL,
    budget DECIMAL(10,2),
    interests TEXT[] DEFAULT '{}',
    plan_details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.traveller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_history ENABLE ROW LEVEL SECURITY;

-- Create policies for traveller_profiles
CREATE POLICY "Users can view own profile" ON public.traveller_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.traveller_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.traveller_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own profile" ON public.traveller_profiles
    FOR DELETE USING (auth.uid() = user_id);

-- Create policies for travel_history
CREATE POLICY "Users can view own travel history" ON public.travel_history
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own travel history" ON public.travel_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own travel history" ON public.travel_history
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own travel history" ON public.travel_history
    FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS traveller_profiles_user_id_idx ON public.traveller_profiles(user_id);
CREATE INDEX IF NOT EXISTS travel_history_user_id_idx ON public.travel_history(user_id);
CREATE INDEX IF NOT EXISTS travel_history_created_at_idx ON public.travel_history(created_at DESC);

-- Create a function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for traveller_profiles
CREATE TRIGGER on_traveller_profiles_updated
    BEFORE UPDATE ON public.traveller_profiles
    FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();