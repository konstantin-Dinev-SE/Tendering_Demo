"use client";

import { useState } from "react";
import { useCPVCodes, useProcedureTypes } from "@/hooks/use-nomenclature";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search } from "lucide-react";

export default function NomenclaturePage() {
  const [cpvSearch, setCpvSearch] = useState("");
  const { data: cpvCodes, isLoading: cpvLoading } = useCPVCodes(
    cpvSearch.length >= 2 ? cpvSearch : undefined
  );
  const { data: procedures, isLoading: procLoading } = useProcedureTypes();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Nomenclature Browser</h1>
        <p className="mt-1 text-muted-foreground">
          Browse CPV codes and procedure types
        </p>
      </div>

      <Tabs defaultValue="cpv">
        <TabsList>
          <TabsTrigger value="cpv">CPV Codes</TabsTrigger>
          <TabsTrigger value="procedures">Procedure Types</TabsTrigger>
        </TabsList>

        <TabsContent value="cpv" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Common Procurement Vocabulary (CPV)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search CPV codes (min 2 characters)..."
                  value={cpvSearch}
                  onChange={(e) => setCpvSearch(e.target.value)}
                />
              </div>

              {cpvLoading && (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              )}

              {cpvCodes && cpvCodes.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cpvCodes.map((cpv) => (
                      <TableRow key={cpv.code}>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">
                            {cpv.code}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {cpv.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {cpv.description || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {cpvCodes && cpvCodes.length === 0 && cpvSearch.length >= 2 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No CPV codes found for &quot;{cpvSearch}&quot;
                </p>
              )}

              {!cpvSearch && !cpvLoading && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Enter at least 2 characters to search CPV codes
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="procedures" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Procedure Types</CardTitle>
            </CardHeader>
            <CardContent>
              {procLoading && (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              )}

              {procedures && procedures.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {procedures.map((proc) => (
                      <TableRow key={proc.id}>
                        <TableCell className="font-mono text-sm">
                          {proc.id}
                        </TableCell>
                        <TableCell className="font-medium">
                          {proc.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {proc.description || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {procedures && procedures.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No procedure types available. Make sure API credentials are
                  configured.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
