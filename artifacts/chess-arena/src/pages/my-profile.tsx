import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useUpdateUserSkin, useGetUserProfile, useGetUserStats, getGetUserProfileQueryKey, getGetUserStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Crown, Check, Lock, Palette } from "lucide-react";

const SKINS = [
  { id: "Classic", name: "Classic", desc: "Clean serif pieces", pro: false },
  { id: "Neon", name: "Neon Glow", desc: "Cyan glowing pieces", pro: false },
  { id: "Wood", name: "Carved Wood", desc: "Warm timber tones", pro: false },
  { id: "Crystal", name: "Ice Crystal", desc: "Translucent blue", pro: false },
  { id: "Gold", name: "Solid Gold", desc: "Premium gradient", pro: true },
];

export default function MyProfile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateSkin = useUpdateUserSkin();
  const [waitlistEmail, setWaitlistEmail] = useState("");

  const { data: profile, isLoading } = useGetUserProfile(user?.id || 0, {
    query: { enabled: !!user?.id, queryKey: getGetUserProfileQueryKey(user?.id || 0) }
  });

  if (!user) return <div className="p-12 text-center">Please log in.</div>;
  if (isLoading) return <div className="p-12 text-center">Loading...</div>;

  const handleSkinChange = async (skinId: string) => {
    try {
      await updateSkin.mutateAsync({ data: { skin: skinId } });
      toast({ title: "Skin updated", description: `You are now using the ${skinId} skin.` });
      // Ideally we'd invalidate the getMe query too to update context
    } catch (e) {
      toast({ title: "Update failed", variant: "destructive" });
    }
  };

  const handleWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    toast({ title: "Added to waitlist", description: "We'll notify you when Pro is available." });
    setWaitlistEmail("");
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-serif font-bold mb-2">My Arena</h1>
          <p className="text-muted-foreground text-lg">Manage your profile, settings, and style.</p>
        </div>
        <Link href={`/profile/${user.id}`}>
          <Button variant="outline">View Public Profile</Button>
        </Link>
      </div>

      <div className="grid md:grid-cols-[1fr_300px] gap-8">
        <div className="space-y-8">
          {/* Piece Skin Selector */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2">
                <Palette className="w-6 h-6 text-primary" />
                Piece Style
              </CardTitle>
              <CardDescription>
                Customize how your pieces look on the board.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                {SKINS.map((skin) => {
                  const isActive = user.activeSkin === skin.id;
                  const isLocked = skin.pro && !user.isPro;

                  return (
                    <div 
                      key={skin.id}
                      onClick={() => !isLocked && !isActive && handleSkinChange(skin.id)}
                      className={`
                        relative p-4 rounded-xl border-2 transition-all overflow-hidden
                        ${isActive ? 'border-primary bg-primary/5' : 'border-border/50 bg-secondary/20'}
                        ${!isLocked && !isActive ? 'cursor-pointer hover:border-primary/50 hover:bg-secondary/50' : ''}
                        ${isLocked ? 'opacity-80' : ''}
                      `}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-bold text-lg flex items-center gap-2">
                            {skin.name}
                            {skin.pro && <Crown className="w-4 h-4 text-primary" />}
                          </div>
                          <div className="text-sm text-muted-foreground">{skin.desc}</div>
                        </div>
                        {isActive && (
                          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                            <Check className="w-4 h-4" />
                          </div>
                        )}
                        {isLocked && (
                          <div className="w-6 h-6 rounded-full bg-background border border-border flex items-center justify-center text-muted-foreground">
                            <Lock className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      
                      {/* Preview mini board */}
                      <div className="mt-4 flex gap-2 justify-center py-2 bg-background rounded-lg border border-border/50 select-none">
                        <span className={`text-2xl ${
                          skin.id === "Neon" ? "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" :
                          skin.id === "Wood" ? "text-amber-700 drop-shadow-[1px_2px_2px_rgba(0,0,0,0.5)]" :
                          skin.id === "Crystal" ? "text-blue-200 opacity-80 mix-blend-screen" :
                          skin.id === "Gold" ? "text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-700" :
                          "text-foreground"
                        }`}>♘</span>
                        <span className={`text-2xl font-bold ${
                          skin.id === "Neon" ? "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" :
                          skin.id === "Wood" ? "text-amber-700 drop-shadow-[1px_2px_2px_rgba(0,0,0,0.5)]" :
                          skin.id === "Crystal" ? "text-blue-200 opacity-80 mix-blend-screen" :
                          skin.id === "Gold" ? "text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-700" :
                          "text-foreground"
                        }`}>♞</span>
                      </div>

                      {isLocked && (
                        <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] flex items-center justify-center">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground">
                                Unlock Pro
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle className="text-2xl font-serif flex items-center gap-2">
                                  <Crown className="text-primary w-6 h-6" /> Arena Pro
                                </DialogTitle>
                                <DialogDescription>
                                  Join the elite. Get exclusive skins, deep game analysis, and more.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="py-6 space-y-4">
                                <ul className="space-y-3">
                                  <li className="flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary"><Check className="w-4 h-4"/></div>
                                    <span>Exclusive <strong>Gold</strong> piece skin</span>
                                  </li>
                                  <li className="flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary"><Check className="w-4 h-4"/></div>
                                    <span>Stockfish 16 post-game analysis</span>
                                  </li>
                                  <li className="flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary"><Check className="w-4 h-4"/></div>
                                    <span>Unlimited game history</span>
                                  </li>
                                </ul>
                                <div className="p-4 bg-secondary/50 rounded-lg text-center mt-6">
                                  <div className="text-3xl font-bold font-mono mb-1">$9.99<span className="text-lg text-muted-foreground font-sans">/mo</span></div>
                                  <div className="text-sm text-primary font-medium">Coming Soon</div>
                                </div>
                                <form onSubmit={handleWaitlist} className="flex gap-2 pt-2">
                                  <Input 
                                    type="email" 
                                    placeholder="Enter email to join waitlist" 
                                    value={waitlistEmail}
                                    onChange={(e) => setWaitlistEmail(e.target.value)}
                                    required
                                  />
                                  <Button type="submit">Join Waitlist</Button>
                                </form>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-card to-card/50 border-border overflow-hidden relative">
            {!user.isPro && (
              <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
            )}
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Account Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              {user.isPro ? (
                <div className="text-center py-4">
                  <Crown className="w-12 h-12 text-primary mx-auto mb-3" />
                  <div className="font-bold text-lg text-primary mb-1">PRO MEMBER</div>
                  <p className="text-sm text-muted-foreground">Thank you for supporting the Arena.</p>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mx-auto mb-3">
                    <User className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div className="font-bold text-lg mb-1">Standard Account</div>
                  <p className="text-sm text-muted-foreground mb-6">Upgrade to unlock full analysis and premium styles.</p>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold">
                        <Crown className="w-4 h-4 mr-2" /> Upgrade to Pro
                      </Button>
                    </DialogTrigger>
                    {/* Reuse the dialog content from above */}
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-serif flex items-center gap-2">
                          <Crown className="text-primary w-6 h-6" /> Arena Pro
                        </DialogTitle>
                        <DialogDescription>
                          Join the elite. Get exclusive skins, deep game analysis, and more.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="py-6 space-y-4">
                        <ul className="space-y-3">
                          <li className="flex items-center gap-3">
                            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary"><Check className="w-4 h-4"/></div>
                            <span>Exclusive <strong>Gold</strong> piece skin</span>
                          </li>
                          <li className="flex items-center gap-3">
                            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary"><Check className="w-4 h-4"/></div>
                            <span>Stockfish 16 post-game analysis</span>
                          </li>
                        </ul>
                        <div className="p-4 bg-secondary/50 rounded-lg text-center mt-6">
                          <div className="text-3xl font-bold font-mono mb-1">$9.99<span className="text-lg text-muted-foreground font-sans">/mo</span></div>
                          <div className="text-sm text-primary font-medium">Coming Soon</div>
                        </div>
                        <form onSubmit={handleWaitlist} className="flex gap-2 pt-2">
                          <Input 
                            type="email" 
                            placeholder="Enter email" 
                            value={waitlistEmail}
                            onChange={(e) => setWaitlistEmail(e.target.value)}
                            required
                          />
                          <Button type="submit">Waitlist</Button>
                        </form>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}