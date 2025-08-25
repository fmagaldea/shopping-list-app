import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { X } from "lucide-react";
import type { ListItem } from "@shared/schema";

interface ListItemProps {
  item: ListItem;
  onUpdate: (id: string, updates: Partial<Pick<ListItem, 'name' | 'quantity' | 'completed'>>) => void;
  onDelete: (id: string) => void;
  disabled?: boolean;
}

export function ShoppingListItem({ item, onUpdate, onDelete, disabled = false }: ListItemProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingQuantity, setIsEditingQuantity] = useState(false);
  const [nameValue, setNameValue] = useState(item.name);
  const [quantityValue, setQuantityValue] = useState(item.quantity || "1");

  const handleNameSubmit = () => {
    if (nameValue.trim() && nameValue !== item.name) {
      onUpdate(item.id, { name: nameValue.trim() });
    } else {
      setNameValue(item.name);
    }
    setIsEditingName(false);
  };

  const handleQuantitySubmit = () => {
    if (quantityValue.trim() && quantityValue !== item.quantity) {
      onUpdate(item.id, { quantity: quantityValue.trim() });
    } else {
      setQuantityValue(item.quantity || "1");
    }
    setIsEditingQuantity(false);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleNameSubmit();
    } else if (e.key === "Escape") {
      setNameValue(item.name);
      setIsEditingName(false);
    }
  };

  const handleQuantityKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleQuantitySubmit();
    } else if (e.key === "Escape") {
      setQuantityValue(item.quantity || "1");
      setIsEditingQuantity(false);
    }
  };

  const handleToggleCompleted = (checked: boolean) => {
    onUpdate(item.id, { completed: checked });
  };

  return (
    <div 
      className={`flex items-center space-x-4 p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors ${
        item.completed ? 'opacity-60 bg-slate-50' : ''
      }`}
      data-testid={`item-${item.id}`}
    >
      <Checkbox
        checked={item.completed}
        onCheckedChange={handleToggleCompleted}
        disabled={disabled}
        className="w-5 h-5"
        data-testid={`checkbox-item-${item.id}`}
      />
      
      <div className="flex-1">
        {isEditingName ? (
          <Input
            value={nameValue}
            onChange={(e) => setNameValue(e.target.value)}
            onBlur={handleNameSubmit}
            onKeyDown={handleNameKeyDown}
            className="w-full border-none p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            disabled={disabled}
            autoFocus
            data-testid={`input-edit-name-${item.id}`}
          />
        ) : (
          <span
            className={`cursor-pointer ${item.completed ? 'line-through text-slate-600' : 'text-slate-800'}`}
            onClick={() => !disabled && setIsEditingName(true)}
            data-testid={`text-item-name-${item.id}`}
          >
            {item.name}
          </span>
        )}
      </div>
      
      <div className="w-20">
        {isEditingQuantity ? (
          <Input
            value={quantityValue}
            onChange={(e) => setQuantityValue(e.target.value)}
            onBlur={handleQuantitySubmit}
            onKeyDown={handleQuantityKeyDown}
            className="w-full text-sm text-center border-none p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            disabled={disabled}
            autoFocus
            data-testid={`input-edit-quantity-${item.id}`}
          />
        ) : (
          <span
            className={`text-sm cursor-pointer text-center block ${
              item.completed ? 'text-slate-500' : 'text-slate-600'
            }`}
            onClick={() => !disabled && setIsEditingQuantity(true)}
            data-testid={`text-item-quantity-${item.id}`}
          >
            {item.quantity || "1"}
          </span>
        )}
      </div>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onDelete(item.id)}
        disabled={disabled}
        className="p-1.5 text-slate-400 hover:text-destructive transition-colors"
        data-testid={`button-delete-item-${item.id}`}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
