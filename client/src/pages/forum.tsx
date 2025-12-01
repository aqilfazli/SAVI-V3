import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Layout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/lib/auth-store";
import { queryClient } from "@/lib/queryClient";
import {
  MessageSquare,
  Plus,
  Eye,
  Clock,
  Pin,
  Lock,
  Search,
  ArrowLeft,
  Send,
  Trash2,
} from "lucide-react";
import type { ForumThread, ForumComment, User } from "@shared/schema";

const threadSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  content: z.string().min(20, "Content must be at least 20 characters"),
  category: z.string().optional(),
});

const commentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty"),
});

type ThreadForm = z.infer<typeof threadSchema>;
type CommentForm = z.infer<typeof commentSchema>;

function ThreadCard({
  thread,
  onClick,
}: {
  thread: ForumThread;
  onClick: () => void;
}) {
  const { isAuthenticated, accessToken, hasRole, user } = useAuthStore();
  const { toast } = useToast();

  const canDelete =
    hasRole("superadmin") ||
    (user &&
      ((thread as any).user
        ? user.id === (thread as any).user.id
        : user.id === (thread as any).userId));

  const deleteThreadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/forum/threads/${thread.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!res.ok) throw new Error("Failed to delete thread");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/threads"] });
      toast({
        title: "Thread deleted",
        description: "The thread was removed.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete thread.",
      });
    },
  });

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canDelete) return;
    const ok = window.confirm(
      "Hapus thread ini? Ini aksi tidak dapat dibatalkan."
    );
    if (!ok) return;
    deleteThreadMutation.mutate();
  };

  return (
    <Card className="hover-elevate cursor-pointer" onClick={onClick}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary text-primary-foreground">
                U
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                {thread.isPinned && <Pin className="w-3 h-3 text-primary" />}
                {thread.isLocked && (
                  <Lock className="w-3 h-3 text-muted-foreground" />
                )}
                <CardTitle className="text-base">{thread.title}</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Posted {new Date(thread.createdAt!).toLocaleDateString()}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {thread.category && (
              <Badge variant="secondary">{thread.category}</Badge>
            )}
            {canDelete && (
              <button
                onClick={handleDelete}
                className="text-destructive hover:text-destructive/80"
                aria-label="Delete thread"
                data-testid={`button-delete-thread-${thread.id}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground line-clamp-2">
          {thread.content}
        </p>
      </CardContent>
      <CardFooter className="text-xs text-muted-foreground gap-4">
        <div className="flex items-center gap-1">
          <Eye className="w-3 h-3" />
          {thread.viewCount} views
        </div>
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {new Date(thread.createdAt!).toLocaleDateString()}
        </div>
      </CardFooter>
    </Card>
  );
}

function ThreadDetail({
  thread,
  onBack,
}: {
  thread: ForumThread & { comments?: ForumComment[] };
  onBack: () => void;
}) {
  const { toast } = useToast();
  const { isAuthenticated, accessToken, hasRole } = useAuthStore();

  const form = useForm<CommentForm>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (data: CommentForm) => {
      const response = await fetch(`/api/forum/threads/${thread.id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to add comment");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/forum/threads", thread.id],
      });
      form.reset();
      toast({
        title: "Comment Added",
        description: "Your comment has been posted.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to post comment.",
      });
    },
  });

  const deleteThreadMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/forum/threads/${thread.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) throw new Error("Failed to delete thread");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/threads"] });
      onBack();
      toast({
        title: "Thread Deleted",
        description: "The thread has been removed.",
      });
    },
  });

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        onClick={onBack}
        className="gap-2"
        data-testid="button-back-to-threads"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Threads
      </Button>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                {thread.user?.avatar ? (
                  <AvatarImage
                    src={thread.user.avatar}
                    alt={thread.user.fullName || "User avatar"}
                  />
                ) : (
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {thread.user?.fullName?.[0] || "U"}
                  </AvatarFallback>
                )}
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  {thread.isPinned && <Pin className="w-4 h-4 text-primary" />}
                  {thread.isLocked && (
                    <Lock className="w-4 h-4 text-muted-foreground" />
                  )}
                  <CardTitle>{thread.title}</CardTitle>
                </div>
                <CardDescription>
                  Posted on {new Date(thread.createdAt!).toLocaleString()}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {thread.category && (
                <Badge variant="secondary">{thread.category}</Badge>
              )}
              {hasRole("admin", "superadmin") && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => deleteThreadMutation.mutate()}
                  data-testid="button-delete-thread"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap">{thread.content}</p>
        </CardContent>
        <CardFooter className="text-sm text-muted-foreground">
          <Eye className="w-4 h-4 mr-1" />
          {thread.viewCount} views
        </CardFooter>
      </Card>

      <div className="space-y-4">
        <h3 className="font-semibold">
          Comments ({thread.comments?.length || 0})
        </h3>

        {thread.comments?.map((comment) => (
          <Card key={comment.id}>
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <Avatar className="h-8 w-8">
                  {comment.user?.avatar ? (
                    <AvatarImage
                      src={comment.user.avatar}
                      alt={comment.user.fullName || "User avatar"}
                    />
                  ) : (
                    <AvatarFallback className="bg-muted">
                      {comment.user?.fullName?.[0] || "U"}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">
                    {new Date(comment.createdAt!).toLocaleString()}
                  </p>
                  <p className="text-sm">{comment.content}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {thread.comments?.length === 0 && (
          <Card className="p-6 text-center">
            <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              No comments yet. Be the first to comment!
            </p>
          </Card>
        )}

        {isAuthenticated && !thread.isLocked && (
          <Card>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) =>
                  addCommentMutation.mutate(data)
                )}
              >
                <CardContent className="pt-4">
                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea
                            placeholder="Write a comment..."
                            className="min-h-20"
                            {...field}
                            data-testid="input-comment"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter>
                  <Button
                    type="submit"
                    disabled={addCommentMutation.isPending}
                    data-testid="button-submit-comment"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Post Comment
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function ForumPage() {
  const [search, setSearch] = useState("");
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();
  const { isAuthenticated, accessToken } = useAuthStore();

  const { data: threads, isLoading } = useQuery<ForumThread[]>({
    queryKey: ["/api/forum/threads"],
    queryFn: async () => {
      const res = await fetch("/api/forum/threads");
      if (!res.ok) throw new Error("Failed to fetch threads");
      const data = await res.json();
      return data as ForumThread[];
    },
  });

  const { data: threadDetail } = useQuery<
    ForumThread & { comments: ForumComment[] }
  >({
    queryKey: ["/api/forum/threads", selectedThread],
    enabled: !!selectedThread,
    queryFn: async ({ queryKey }) => {
      const id = String(queryKey[1]);
      const res = await fetch(`/api/forum/threads/${id}`);
      if (!res.ok) throw new Error("Failed to fetch thread");
      const data = await res.json();
      return data as ForumThread & { comments: ForumComment[] };
    },
  });

  const form = useForm<ThreadForm>({
    resolver: zodResolver(threadSchema),
    defaultValues: {
      title: "",
      content: "",
      category: "",
    },
  });

  const createThreadMutation = useMutation({
    mutationFn: async (data: ThreadForm) => {
      const response = await fetch("/api/forum/threads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create thread");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forum/threads"] });
      setIsCreateOpen(false);
      form.reset();
      toast({
        title: "Thread Created",
        description: "Your discussion thread has been posted.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create thread.",
      });
    },
  });

  const filteredThreads = threads?.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.content.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <Layout title="Forum">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </Layout>
    );
  }

  if (selectedThread && threadDetail) {
    return (
      <Layout title="Forum">
        <ThreadDetail
          thread={threadDetail}
          onBack={() => setSelectedThread(null)}
        />
      </Layout>
    );
  }

  return (
    <Layout title="Community Forum">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Discussion Forum</h2>
            <p className="text-muted-foreground">
              Share knowledge and discuss about smart agriculture
            </p>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search threads..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-threads"
              />
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button
                  disabled={!isAuthenticated}
                  data-testid="button-new-thread"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  New Thread
                </Button>
              </DialogTrigger>
              <DialogContent>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit((data) =>
                      createThreadMutation.mutate(data)
                    )}
                  >
                    <DialogHeader>
                      <DialogTitle>Create New Thread</DialogTitle>
                      <DialogDescription>
                        Start a new discussion with the community
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Thread title"
                                {...field}
                                data-testid="input-thread-title"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category (Optional)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., General, Technical, Tips"
                                {...field}
                                data-testid="input-thread-category"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="content"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Content</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Write your discussion here..."
                                className="min-h-32"
                                {...field}
                                data-testid="input-thread-content"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <DialogFooter>
                      <Button
                        type="submit"
                        disabled={createThreadMutation.isPending}
                        data-testid="button-create-thread"
                      >
                        Create Thread
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="space-y-4">
          {filteredThreads?.length === 0 ? (
            <Card className="p-12 text-center">
              <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Threads Found</h3>
              <p className="text-muted-foreground mb-4">
                {search
                  ? "Try a different search term."
                  : "Be the first to start a discussion!"}
              </p>
              {isAuthenticated && !search && (
                <Button onClick={() => setIsCreateOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Thread
                </Button>
              )}
            </Card>
          ) : (
            filteredThreads?.map((thread) => {
              return (
                <ThreadCard
                  key={thread.id}
                  thread={thread}
                  onClick={() => setSelectedThread(thread.id)}
                />
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
}
