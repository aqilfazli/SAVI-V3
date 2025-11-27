import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Home, ArrowLeft, Leaf, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md text-center">
        <CardHeader className="pb-4">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
              <Search className="w-10 h-10 text-muted-foreground" />
            </div>
          </div>
          <CardTitle className="text-6xl font-bold text-primary mb-2">404</CardTitle>
          <CardDescription className="text-lg">
            Page Not Found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-6">
            Oops! The page you're looking for doesn't exist or has been moved.
          </p>
          <div className="flex items-center justify-center gap-2 p-4 rounded-lg bg-primary/5 border border-primary/10">
            <Leaf className="w-5 h-5 text-primary" />
            <p className="text-sm">
              Our robots haven't planted any vegetables here yet!
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Link href="/" className="w-full">
            <Button className="w-full gap-2" data-testid="button-go-home">
              <Home className="w-4 h-4" />
              Go to Homepage
            </Button>
          </Link>
          <Button variant="ghost" onClick={() => window.history.back()} className="gap-2" data-testid="button-go-back">
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
