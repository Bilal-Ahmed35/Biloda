-- =============================================================================
-- BILODA Migration 0002: Strict Row Level Security (RLS) Policies
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pin_comparisons ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
CREATE POLICY "Profiles are publicly viewable"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- -----------------------------------------------------------------------------
-- pins (private pins are visible only to their owner)
-- -----------------------------------------------------------------------------
CREATE POLICY "Public pins or owner pins are viewable"
  ON public.pins FOR SELECT
  USING (is_private = false OR auth.uid() = user_id);

CREATE POLICY "Authenticated users can create their own pins"
  ON public.pins FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pins"
  ON public.pins FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own pins"
  ON public.pins FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- boards (private boards are visible only to their owner)
-- -----------------------------------------------------------------------------
CREATE POLICY "Public boards or owner boards are viewable"
  ON public.boards FOR SELECT
  USING (is_private = false OR auth.uid() = user_id);

CREATE POLICY "Authenticated users can create their own boards"
  ON public.boards FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own boards"
  ON public.boards FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own boards"
  ON public.boards FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- board_pins (strictly respects parent board privacy & pin privacy)
-- -----------------------------------------------------------------------------
CREATE POLICY "Board pins visible only when board and pin are accessible"
  ON public.board_pins FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.boards b
      WHERE b.id = board_pins.board_id
        AND (b.is_private = false OR b.user_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.pins p
      WHERE p.id = board_pins.pin_id
        AND (p.is_private = false OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Board owners can add accessible pins to their boards"
  ON public.board_pins FOR INSERT
  WITH CHECK (
    auth.uid() = added_by
    AND EXISTS (
      SELECT 1 FROM public.boards b
      WHERE b.id = board_pins.board_id
        AND b.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM public.pins p
      WHERE p.id = board_pins.pin_id
        AND (p.is_private = false OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Board owners can remove pins from their boards"
  ON public.board_pins FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.boards b
      WHERE b.id = board_pins.board_id
        AND b.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- likes
-- -----------------------------------------------------------------------------
CREATE POLICY "Likes on accessible pins are viewable"
  ON public.likes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.pins p
      WHERE p.id = likes.pin_id
        AND (p.is_private = false OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Authenticated users can like accessible pins"
  ON public.likes FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.pins p
      WHERE p.id = likes.pin_id
        AND (p.is_private = false OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can remove their own likes"
  ON public.likes FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- comments
-- -----------------------------------------------------------------------------
CREATE POLICY "Comments on accessible pins are viewable"
  ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.pins p
      WHERE p.id = comments.pin_id
        AND (p.is_private = false OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Authenticated users can comment on accessible pins"
  ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.pins p
      WHERE p.id = comments.pin_id
        AND (p.is_private = false OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Users can update their own comments"
  ON public.comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
  ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- follows
-- -----------------------------------------------------------------------------
CREATE POLICY "Follow relationships are publicly viewable"
  ON public.follows FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can follow others"
  ON public.follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id AND follower_id <> following_id);

CREATE POLICY "Users can unfollow others"
  ON public.follows FOR DELETE
  USING (auth.uid() = follower_id);

-- -----------------------------------------------------------------------------
-- ai_plans (strictly private to owner)
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view their own AI plans"
  ON public.ai_plans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own AI plans"
  ON public.ai_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own AI plans"
  ON public.ai_plans FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own AI plans"
  ON public.ai_plans FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- plan_tasks (authorized strictly through parent ai_plans ownership)
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view tasks of their own AI plans"
  ON public.plan_tasks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_plans ap
      WHERE ap.id = plan_tasks.plan_id
        AND ap.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert tasks into their own AI plans"
  ON public.plan_tasks FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_plans ap
      WHERE ap.id = plan_tasks.plan_id
        AND ap.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update tasks of their own AI plans"
  ON public.plan_tasks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_plans ap
      WHERE ap.id = plan_tasks.plan_id
        AND ap.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_plans ap
      WHERE ap.id = plan_tasks.plan_id
        AND ap.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete tasks of their own AI plans"
  ON public.plan_tasks FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_plans ap
      WHERE ap.id = plan_tasks.plan_id
        AND ap.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- pin_comparisons (strictly private to owner)
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view their own pin comparisons"
  ON public.pin_comparisons FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own pin comparisons"
  ON public.pin_comparisons FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pin comparisons"
  ON public.pin_comparisons FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own pin comparisons"
  ON public.pin_comparisons FOR DELETE
  USING (auth.uid() = user_id);
